"""
Normalized skill extraction: matches canonical skills and their aliases
against free text using word-boundary matching (not naive substrings),
so "Java" doesn't match inside "JavaScript" and "JS" matches as its own
token but not inside "Jsmith".
"""
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.utils.text import contains_token

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "skills.json"


@dataclass
class SkillEntry:
    canonical: str
    category: str
    aliases: list[str]


@lru_cache
def load_skills() -> list[SkillEntry]:
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return [SkillEntry(canonical=r["canonical"], category=r["category"], aliases=r["aliases"]) for r in raw]


def extract_skills(text: str) -> list[str]:
    """
    Returns deduplicated canonical skill names found in `text`.
    Checks every alias (including the canonical name lowercased) so
    "Postgres" and "PostgreSQL" both resolve to the same canonical skill.
    """
    if not text:
        return []
    text_lower = text.lower()
    found: list[str] = []
    for entry in load_skills():
        candidates = set(a.lower() for a in entry.aliases) | {entry.canonical.lower()}
        if any(contains_token(text_lower, alias) for alias in candidates):
            found.append(entry.canonical)
    return found


def skill_category(canonical_name: str) -> str | None:
    for entry in load_skills():
        if entry.canonical == canonical_name:
            return entry.category
    return None
