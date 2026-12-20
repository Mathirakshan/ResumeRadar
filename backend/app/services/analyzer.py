"""
Orchestrates skill extraction + scoring + recommendations into the
response shape the frontend expects. Deterministic by default;
ai_powered is only ever true when an AI provider call actually
succeeded and was actually used for this response's tips.
"""
import logging

from app.services.skill_extractor import extract_skills
from app.services import scoring
from app.services import recommendation_service as rec
from app.services.ai_provider import AIProvider

logger = logging.getLogger("resumeradar")


async def analyze(
    resume_text: str,
    job_description: str,
    ai_provider: AIProvider,
    use_ai_recommendations: bool,
    include_ats: bool = True,
    include_courses: bool = True,
    include_career_paths: bool = True,
    include_rewriter: bool = False,
    include_interview_questions: bool = False,
) -> dict:
    jd_skills = extract_skills(job_description)
    resume_skills = extract_skills(resume_text)
    matched = [s for s in jd_skills if s in resume_skills]
    missing = [s for s in jd_skills if s not in resume_skills]

    skill_match_percent = scoring.compute_skill_match_percent(matched, jd_skills)

    checklist = scoring.build_ats_checklist(resume_text)
    for i, c in enumerate(checklist):
        if c.label == "Job Keyword Coverage":
            if skill_match_percent >= 60:
                checklist[i] = scoring.ATSCheck(c.label, "passed", True, f"High match ({skill_match_percent}%) with required job description keywords.")
            elif skill_match_percent >= 35:
                checklist[i] = scoring.ATSCheck(c.label, "warning", True, f"Moderate match ({skill_match_percent}%). Add missing skills to improve keyword score.")
            else:
                checklist[i] = scoring.ATSCheck(c.label, "failed", False, f"Low keyword coverage ({skill_match_percent}%). Major job description skills are missing.")

    ats_score = scoring.compute_ats_score(checklist) if include_ats else 0
    breakdown = scoring.compute_score_breakdown(resume_text, skill_match_percent, matched)
    resume_score = scoring.compute_resume_score(breakdown)

    career_paths = rec.compute_career_paths(resume_skills) if include_career_paths else []
    top_role_key = rec.top_role_key(career_paths)
    top_role = career_paths[0]["role"] if career_paths else "Software Engineer"

    ai_powered = False
    tips: list[str] | None = None

    if use_ai_recommendations:
        try:
            ai_tips = await ai_provider.generate_recommendations(
                resume_text, job_description, {"matched": matched, "missing": missing, "resume_score": resume_score}
            )
            if ai_tips:
                tips = ai_tips
                ai_powered = True
        except Exception as e:
            logger.warning("AI recommendation generation failed, falling back to deterministic tips: %s", type(e).__name__)

    if tips is None:
        tips = rec.generate_tips(matched, missing, checklist)

    result = {
        "success": True,
        "ai_powered": ai_powered,
        "resume_score": resume_score,
        "skill_match_percent": skill_match_percent,
        "ats_score": ats_score,
        "score_msg": scoring.score_message(resume_score),
        "total_matched": len(matched),
        "total_missing": len(missing),
        "matched_skills": matched,
        "missing_skills": missing,
        "tips": tips,
        "career_paths": career_paths if include_career_paths else [],
        "rewrite_suggestions": [rec.default_rewrite_suggestion(matched, top_role)] if include_rewriter else [],
        "interview_questions": rec.get_interview_questions(top_role_key) if include_interview_questions else [],
        "salary_range": rec.get_salary_estimate(top_role_key),
        "portfolio_recommendations": rec.get_portfolio_recommendations(top_role_key),
        "ats_checklist": [{"label": c.label, "status": c.status, "pass": c.passed, "reason": c.reason} for c in checklist] if include_ats else [],
        "courses": rec.get_courses(missing) if include_courses else [],
        "score_breakdown": {
            "skill_match": breakdown.skill_match,
            "experience_relevance": breakdown.experience_relevance,
            "projects": breakdown.projects,
            "keyword_coverage": breakdown.keyword_coverage,
            "quantified_achievements": breakdown.quantified_achievements,
            "structure": breakdown.structure,
        },
    }
    return result
