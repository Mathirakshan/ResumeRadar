from fastapi import APIRouter, Depends, UploadFile, File, Form

from app.dependencies import get_ai_provider
from app.models.requests import AnalyzeTextRequest
from app.models.responses import AnalyzeResponse
from app.services.ai_provider import AIProvider
from app.services.file_parser import read_upload_limited
from app.services.resume_service import run_analysis, run_text_analysis

router = APIRouter(tags=["analyze"])


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    include_ats: bool = Form(True),
    include_courses: bool = Form(True),
    include_career_paths: bool = Form(True),
    include_rewriter: bool = Form(False),
    include_interview_questions: bool = Form(False),
    ai_provider: AIProvider = Depends(get_ai_provider),
):
    file_bytes = await read_upload_limited(resume)
    return await run_analysis(
        file_bytes=file_bytes,
        filename=resume.filename,
        content_type=resume.content_type,
        job_description=job_description,
        ai_provider=ai_provider,
        include_ats=include_ats,
        include_courses=include_courses,
        include_career_paths=include_career_paths,
        include_rewriter=include_rewriter,
        include_interview_questions=include_interview_questions,
    )


@router.post("/analyze-text", response_model=AnalyzeResponse)
async def analyze_resume_text(
    body: AnalyzeTextRequest,
    ai_provider: AIProvider = Depends(get_ai_provider),
):
    return await run_text_analysis(
        resume_text=body.resume_text,
        job_description=body.job_description,
        ai_provider=ai_provider,
        include_ats=body.include_ats,
        include_courses=body.include_courses,
        include_career_paths=body.include_career_paths,
        include_rewriter=body.include_rewriter,
        include_interview_questions=body.include_interview_questions,
    )
