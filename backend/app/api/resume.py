"""
Resume utility endpoints:
- POST /api/resume/extract: safe text extraction from PDF/DOCX uploads
- POST /api/resume/export-docx: ATS-friendly DOCX resume builder download
"""
from fastapi import APIRouter, UploadFile, File
from fastapi.responses import Response

from app.models.requests import ResumeExportRequest
from app.models.responses import ExtractResumeResponse
from app.services.export_service import build_resume_docx, safe_filename
from app.services.file_parser import read_upload_limited
from app.services.resume_service import resolve_resume
from app.utils.text import word_count

router = APIRouter(prefix="/api/resume", tags=["resume"])


@router.post("/extract", response_model=ExtractResumeResponse)
async def extract_resume(resume: UploadFile = File(...)):
    file_bytes = await read_upload_limited(resume)
    parsed = await resolve_resume(file_bytes, resume.filename, resume.content_type)
    return ExtractResumeResponse(
        text=parsed.text,
        file_type=parsed.file_type,
        page_count=parsed.page_count,
        characters=len(parsed.text),
        word_count=word_count(parsed.text),
    )


@router.post("/export-docx")
async def export_resume_docx(body: ResumeExportRequest):
    docx_bytes = build_resume_docx(body)
    filename = safe_filename(body.full_name)
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )
