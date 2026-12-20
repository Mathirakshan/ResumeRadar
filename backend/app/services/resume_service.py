"""
Thin orchestration layer so the API route stays simple: resolves
resume text (from an uploaded file or already-extracted text),
enforces length limits, and times the whole analysis.
"""
import time

from app.core.errors import AppError
from app.config import settings
from app.services.file_parser import extract_resume_text, ParsedResume
from app.services import analyzer
from app.services.ai_provider import AIProvider
from app.utils.text import normalize_whitespace, word_count


async def resolve_resume(file_bytes: bytes | None, filename: str | None, content_type: str | None) -> ParsedResume:
    if not file_bytes:
        raise AppError("MISSING_RESUME", "A resume file is required.", 400)
    parsed = extract_resume_text(filename or "", content_type, file_bytes)
    if len(parsed.text) > settings.max_resume_characters:
        parsed.text = parsed.text[: settings.max_resume_characters]
    return parsed


def validate_resume_text(resume_text: str) -> str:
    text = normalize_whitespace(resume_text or "")
    if not text or word_count(text) < 5:
        raise AppError("MISSING_RESUME", "Please provide resume text (at least a few words).", 400)
    if len(text) > settings.max_resume_characters:
        text = text[: settings.max_resume_characters]
    return text


def validate_job_description(job_description: str) -> str:
    jd = (job_description or "").strip()
    if not jd:
        raise AppError("MISSING_JOB_DESCRIPTION", "job_description is required.", 400)
    if len(jd) > settings.max_job_description_characters:
        jd = jd[: settings.max_job_description_characters]
    return jd


async def _run_core(
    *,
    resume_text: str,
    file_type: str | None,
    page_count: int | None,
    job_description: str,
    ai_provider: AIProvider,
    include_ats: bool,
    include_courses: bool,
    include_career_paths: bool,
    include_rewriter: bool,
    include_interview_questions: bool,
    start: float,
) -> dict:
    jd = validate_job_description(job_description)
    result = await analyzer.analyze(
        resume_text=resume_text,
        job_description=jd,
        ai_provider=ai_provider,
        use_ai_recommendations=settings.ai_configured,
        include_ats=include_ats,
        include_courses=include_courses,
        include_career_paths=include_career_paths,
        include_rewriter=include_rewriter,
        include_interview_questions=include_interview_questions,
    )
    elapsed_ms = round((time.perf_counter() - start) * 1000)
    result["metadata"] = {
        "file_type": file_type,
        "page_count": page_count,
        "resume_characters": len(resume_text),
        "job_description_characters": len(jd),
        "processing_time_ms": elapsed_ms,
    }
    return result


async def run_analysis(
    *,
    file_bytes: bytes | None,
    filename: str | None,
    content_type: str | None,
    job_description: str,
    ai_provider: AIProvider,
    include_ats: bool,
    include_courses: bool,
    include_career_paths: bool,
    include_rewriter: bool,
    include_interview_questions: bool,
) -> dict:
    start = time.perf_counter()
    parsed = await resolve_resume(file_bytes, filename, content_type)
    return await _run_core(
        resume_text=parsed.text,
        file_type=parsed.file_type,
        page_count=parsed.page_count,
        job_description=job_description,
        ai_provider=ai_provider,
        include_ats=include_ats,
        include_courses=include_courses,
        include_career_paths=include_career_paths,
        include_rewriter=include_rewriter,
        include_interview_questions=include_interview_questions,
        start=start,
    )


async def run_text_analysis(
    *,
    resume_text: str,
    job_description: str,
    ai_provider: AIProvider,
    include_ats: bool,
    include_courses: bool,
    include_career_paths: bool,
    include_rewriter: bool,
    include_interview_questions: bool,
) -> dict:
    start = time.perf_counter()
    cleaned_resume = validate_resume_text(resume_text)
    return await _run_core(
        resume_text=cleaned_resume,
        file_type="text",
        page_count=None,
        job_description=job_description,
        ai_provider=ai_provider,
        include_ats=include_ats,
        include_courses=include_courses,
        include_career_paths=include_career_paths,
        include_rewriter=include_rewriter,
        include_interview_questions=include_interview_questions,
        start=start,
    )
