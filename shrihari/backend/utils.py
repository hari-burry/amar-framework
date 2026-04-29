"""
Production-grade JSON I/O utilities for robust LLM output parsing.
Identical to the original utils.py — no Streamlit dependencies, safe to share.
"""

import json
import re
import logging
from typing import Any, Dict, List, Union, Callable
from functools import wraps

logger = logging.getLogger(__name__)


class JSONParseError(Exception):
    pass


def safe_json_loads(content: str, default: Any = None) -> Any:
    if not content or not isinstance(content, str):
        return default

    content = content.strip()
    content = re.sub(r'^```(?:json)?\s*', '', content, flags=re.MULTILINE)
    content = re.sub(r'\s*```$', '', content, flags=re.MULTILINE)

    try:
        return json.loads(content)
    except json.JSONDecodeError:
        pass

    json_pattern = r'\{(?:[^{}]|{(?:[^{}]|{[^{}]*})*})*\}'
    for match in re.findall(json_pattern, content, re.DOTALL):
        try:
            return json.loads(match)
        except json.JSONDecodeError:
            continue

    start = content.find('{')
    end = content.rfind('}') + 1
    if start != -1 and end > start:
        try:
            return json.loads(content[start:end])
        except json.JSONDecodeError:
            pass

    fixed = _fix_common_json_issues(content)
    if fixed != content:
        try:
            return json.loads(fixed)
        except json.JSONDecodeError:
            pass

    logger.warning(f"Failed to parse JSON from content: {content[:200]}...")
    return default


def _fix_common_json_issues(content: str) -> str:
    content = re.sub(r',\s*}', '}', content)
    content = re.sub(r',\s*]', ']', content)
    content = re.sub(r"'([^']*)'", r'"\1"', content)
    content = re.sub(r'(\w+):', r'"\1":', content)
    return content


def extract_json_value(data: Any, key_path: Union[str, List[str]], default: Any = None) -> Any:
    if isinstance(key_path, str):
        key_path = key_path.split('.')
    current = data
    try:
        for key in key_path:
            if isinstance(current, dict):
                current = current[key]
            elif isinstance(current, list) and key.isdigit():
                current = current[int(key)]
            else:
                return default
        return current
    except (KeyError, IndexError, TypeError, ValueError):
        return default


def validate_llm_response(response: Any, expected_schema: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(response, dict):
        return {key: "" for key in expected_schema.keys()}

    validated = {}
    for key, expected_type in expected_schema.items():
        value = response.get(key, "")
        if isinstance(expected_type, type):
            if isinstance(value, expected_type):
                validated[key] = value
            else:
                try:
                    if expected_type == int:
                        validated[key] = int(float(value)) if value else 0
                    elif expected_type == float:
                        validated[key] = float(value) if value else 0.0
                    elif expected_type == bool:
                        validated[key] = str(value).lower() in ('true', '1', 'yes')
                    elif expected_type == list:
                        validated[key] = value if isinstance(value, list) else [value] if value else []
                    else:
                        validated[key] = str(value)
                except (ValueError, TypeError):
                    validated[key] = expected_type() if callable(expected_type) else ""
        else:
            validated[key] = value
    return validated


def robust_llm_call(func: Callable) -> Callable:
    @wraps(func)
    def wrapper(*args, **kwargs):
        try:
            return func(*args, **kwargs)
        except Exception as e:
            logger.error(f"Error in {func.__name__}: {e}")
            name = func.__name__.lower()
            if "generate" in name:
                return "Error generating content. Please try again."
            elif "scrutinize" in name:
                return []
            elif "validate" in name:
                return {
                    "depth_improvement_percent": 0,
                    "is_genuinely_deeper": False,
                    "depth_analysis": "Validation failed",
                    "recommendation": "accept",
                }
            elif "refine" in name:
                return args[0] if args else "Error refining content."
            return None
    return wrapper


AGENT_SCHEMAS = {
    "generator": {"new_content": str},
    "scrutinizer": {"questions": list},
    "validator": {
        "depth_improvement_percent": (int, float),
        "is_genuinely_deeper": bool,
        "depth_analysis": str,
        "recommendation": str,
    },
    "refiner": {"refined_explanation": str},
    "topic_extractor": {"topic": str},
}
