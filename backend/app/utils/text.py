"""Small, dependency-free text helpers shared across services."""
import re


def normalize_whitespace(text: str) -> str:
    """Collapse repeated whitespace/newlines while keeping paragraph breaks readable."""
    if not text:
        return ""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def word_count(text: str) -> int:
    return len([w for w in re.split(r"\s+", text.strip()) if w])


def truncate(text: str, max_chars: int) -> str:
    return text if len(text) <= max_chars else text[:max_chars]


def escape_regex(token: str) -> str:
    return re.escape(token)


def contains_token(text_lower: str, token_lower: str) -> bool:
    """
    Boundary-aware substring check used for skill matching.
    - Avoids 'Java' matching inside 'JavaScript'.
    - Handles punctuation tokens like 'C++', 'C#', '.NET', 'CI/CD' cleanly
      by requiring non-alphanumeric boundaries on both sides.
    """
    if not token_lower:
        return False
    pattern = r"(?<![a-z0-9])" + escape_regex(token_lower) + r"(?![a-z0-9])"
    return re.search(pattern, text_lower) is not None
