"""
Explainable, documented scoring.

skill_match_percent:
    matched_required / total_required * 100
    (This deterministic pipeline doesn't distinguish "required" vs
    "preferred" skills in the job description — that needs NLP/AI
    extraction, which isn't reliable without a configured AI provider.
    All JD skills are currently treated as required/100% weight. If an
    AI provider is configured, app/services/analyzer.py may use it to
    split required/preferred in a future iteration — see Known Limitations
    in the README.)

resume_score (weighted):
    skill_match              35%
    experience_relevance     20%
    projects                 15%
    keyword_coverage         10%
    quantified_achievements  10%
    structure                10%

ats_score:
    Percentage of ATS checklist items that pass. This is ResumeRadar's
    own compatibility estimate, not a score from a real commercial ATS.
"""
import re
from dataclasses import dataclass

from app.utils.text import word_count


@dataclass
class ScoreBreakdown:
    skill_match: int
    experience_relevance: int
    projects: int
    keyword_coverage: int
    quantified_achievements: int
    structure: int


@dataclass
class ATSCheck:
    label: str
    status: str  # "passed" | "warning" | "failed"
    passed: bool
    reason: str


EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(\+?\d[\d\-\s]{8,}\d)")
QUANTIFIED_RE = re.compile(
    r"\d+%|\d+\s?(users|customers|requests|records|hours|days|ms|clients|transactions)\b|\bx\s?faster\b",
    re.IGNORECASE,
)
ACTION_VERBS = ["developed", "built", "designed", "implemented", "led", "engineered", "created", "spearheaded", "optimized", "managed", "architected", "delivered"]


def compute_skill_match_percent(matched: list[str], jd_skills: list[str]) -> int:
    if not jd_skills:
        return 0
    return round(len(matched) / len(jd_skills) * 100)


def _has_section(text: str, *keywords: str) -> bool:
    return any(re.search(rf"\b{k}\b", text, re.IGNORECASE) for k in keywords)


def build_ats_checklist(resume_text: str) -> list[ATSCheck]:
    has_email = bool(EMAIL_RE.search(resume_text))
    has_phone = bool(PHONE_RE.search(resume_text))
    has_summary = _has_section(resume_text, "summary", "profile", "objective", "about me")
    has_skills_section = _has_section(resume_text, "skills?")
    has_education = _has_section(
        resume_text,
        "education",
        "university",
        "college",
        r"b\.e\.?",
        r"b\.?\s?tech",
        r"m\.?\s?tech",
        r"b\.?\s?sc",
        r"m\.?\s?sc",
        r"bachelor(?:'s)?",
        r"master(?:'s)?",
        r"ph\.?d",
        "degree",
    )
    has_experience = _has_section(resume_text, "experience", "work", "history", "employment", "internship")
    has_projects = _has_section(resume_text, "projects?")
    has_certs = _has_section(resume_text, "certifications?", "certificates?", "courses?", "licenses?")
    quantified = bool(QUANTIFIED_RE.search(resume_text))
    
    action_verb_count = sum(1 for verb in ACTION_VERBS if re.search(rf"\b{verb}\b", resume_text, re.IGNORECASE))
    wc = word_count(resume_text)

    # 1. Contact Information
    if has_email and has_phone:
        contact_check = ATSCheck("Contact Information", "passed", True, "Both email and phone number are present for recruiter contact.")
    elif has_email or has_phone:
        contact_check = ATSCheck("Contact Information", "warning", True, "Found email or phone, but having both is recommended.")
    else:
        contact_check = ATSCheck("Contact Information", "failed", False, "Missing contact details (email/phone). ATS parsers cannot direct recruiters to you.")

    # 2. Professional Summary
    if has_summary:
        summary_check = ATSCheck("Professional Summary", "passed", True, "Professional Summary section clearly defined.")
    else:
        summary_check = ATSCheck("Professional Summary", "warning", False, "No executive summary section detected. Adding a 2-3 line summary improves ATS candidate ranking.")

    # 3. Skills Section
    if has_skills_section:
        skills_check = ATSCheck("Skills Section", "passed", True, "Dedicated Skills section found with clearly indexable keywords.")
    else:
        skills_check = ATSCheck("Skills Section", "failed", False, "Missing a dedicated Skills heading. ATS parsers look specifically for a Skills block.")

    # 4. Education Section
    if has_education:
        edu_check = ATSCheck("Education Section", "passed", True, "Education credentials and degree background detected.")
    else:
        edu_check = ATSCheck("Education Section", "failed", False, "No Education section found. Add your degree, institution, and graduation year.")

    # 5. Work Experience Section
    if has_experience:
        exp_check = ATSCheck("Work Experience Section", "passed", True, "Work history or internship section detected.")
    else:
        exp_check = ATSCheck("Work Experience Section", "warning", False, "No work experience section found. Add internships or relevant roles.")

    # 6. Projects Section
    if has_projects:
        proj_check = ATSCheck("Projects Section", "passed", True, "Projects section found demonstrating practical application of skills.")
    else:
        proj_check = ATSCheck("Projects Section", "warning", False, "No Projects section detected. Key technical projects significantly raise ATS score.")

    # 7. Certifications & Courses
    if has_certs:
        certs_check = ATSCheck("Certifications & Training", "passed", True, "Certifications or relevant courses detected.")
    else:
        certs_check = ATSCheck("Certifications & Training", "warning", True, "No certifications listed. Relevant certifications boost keyword density.")

    # 8. Quantified Achievements
    if quantified:
        quant_check = ATSCheck("Quantified Achievements", "passed", True, "Quantified impact detected (percentages, user numbers, efficiency gains).")
    else:
        quant_check = ATSCheck("Quantified Achievements", "failed", False, "No metrics found. Include quantifiable results like '% increase', 'X users', or 'ms faster'.")

    # 9. Action Verbs
    if action_verb_count >= 3:
        verb_check = ATSCheck("Strong Action Verbs", "passed", True, f"Strong action verbs detected ({action_verb_count}+ found: Built, Designed, Led, Implemented).")
    elif action_verb_count >= 1:
        verb_check = ATSCheck("Strong Action Verbs", "warning", True, "Few action verbs found. Start bullet points with strong verbs (e.g. Engineered, Spearheaded).")
    else:
        verb_check = ATSCheck("Strong Action Verbs", "failed", False, "Bullet points lack strong action verbs. Use verbs like Developed, Implemented, Built.")

    # 10. Resume Length
    if 200 <= wc <= 1000:
        len_check = ATSCheck("Resume Length", "passed", True, f"Optimal word count ({wc} words, standard 1-2 page length).")
    elif 100 <= wc < 200:
        len_check = ATSCheck("Resume Length", "warning", True, f"Resume is relatively concise ({wc} words). Consider adding details on key projects.")
    else:
        len_check = ATSCheck("Resume Length", "failed", False, f"Suboptimal length ({wc} words). Aim for 200-1000 words for single/two-page ATS parsing.")

    # 11. ATS Readability
    if wc > 30:
        read_check = ATSCheck("ATS Text Readability", "passed", True, "Clean plain text format parsable by standard ATS engines.")
    else:
        read_check = ATSCheck("ATS Text Readability", "failed", False, "Insufficient extractable text. The file may be an image-based PDF or corrupted.")

    # 12. Keyword Coverage (Placeholder updated by caller)
    kw_check = ATSCheck("Job Keyword Coverage", "warning", False, "Evaluating keyword match against job description...")

    return [
        contact_check,
        summary_check,
        skills_check,
        edu_check,
        exp_check,
        proj_check,
        certs_check,
        kw_check,
        quant_check,
        verb_check,
        len_check,
        read_check,
    ]


def compute_ats_score(checklist: list[ATSCheck]) -> int:
    if not checklist:
        return 0
    passed = sum(1 for c in checklist if c.passed)
    return round(passed / len(checklist) * 100)


def compute_score_breakdown(
    resume_text: str,
    skill_match_percent: int,
    matched_skills: list[str],
) -> ScoreBreakdown:
    wc = word_count(resume_text)

    experience_relevance = 85 if _has_section(resume_text, "experience", "internship", "worked at", "employed") else 30
    projects = 85 if _has_section(resume_text, "projects?") else 20
    keyword_coverage = skill_match_percent  # direct proxy: how many JD keywords appear in the resume
    quantified_achievements = 90 if QUANTIFIED_RE.search(resume_text) else 25

    structure_signals = [
        bool(EMAIL_RE.search(resume_text)) or bool(PHONE_RE.search(resume_text)),
        _has_section(resume_text, "skills?"),
        _has_section(resume_text, "education"),
        150 <= wc <= 1200,
    ]
    structure = round(sum(structure_signals) / len(structure_signals) * 100)

    return ScoreBreakdown(
        skill_match=skill_match_percent,
        experience_relevance=experience_relevance,
        projects=projects,
        keyword_coverage=keyword_coverage,
        quantified_achievements=quantified_achievements,
        structure=structure,
    )


def compute_resume_score(breakdown: ScoreBreakdown) -> int:
    score = (
        breakdown.skill_match * 0.35
        + breakdown.experience_relevance * 0.20
        + breakdown.projects * 0.15
        + breakdown.keyword_coverage * 0.10
        + breakdown.quantified_achievements * 0.10
        + breakdown.structure * 0.10
    )
    return max(0, min(100, round(score)))


def score_message(resume_score: int) -> str:
    if resume_score >= 80:
        return "Strong match with some opportunities for improvement"
    if resume_score >= 60:
        return "Good match — a few gaps worth addressing"
    return "Needs improvement — several gaps between this resume and the job description"
