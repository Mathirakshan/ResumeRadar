"""
Safe resume file parsing: PDF via pypdf, DOCX via python-docx.
Never trusts the client-supplied MIME type alone; validates extension,
magic bytes, DOCX archive structure (with zip-bomb protection), and
actual extracted text before trusting any of it.
"""
import io
import logging
import zipfile
from dataclasses import dataclass

from fastapi import UploadFile
from pypdf import PdfReader
from docx import Document

from app.core.errors import AppError
from app.utils.text import normalize_whitespace, word_count
from app.utils.validation import (
    get_extension,
    is_supported_extension,
    is_plausible_mime,
    looks_like_pdf,
    looks_like_zip_based_office,
)
from app.config import settings

logger = logging.getLogger("resumeradar")

_UPLOAD_CHUNK_SIZE = 64 * 1024  # 64 KiB
_MAX_DOCX_ENTRIES = 500


@dataclass
class ParsedResume:
    text: str
    file_type: str
    page_count: int | None


async def read_upload_limited(upload: UploadFile, max_bytes: int | None = None) -> bytes:
    """Stream-read an uploaded file with a hard byte ceiling to prevent RAM DoS."""
    limit = max_bytes if max_bytes is not None else settings.max_upload_size_bytes
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(_UPLOAD_CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > limit:
            raise AppError(
                "FILE_TOO_LARGE",
                f"File exceeds the {settings.max_upload_size_mb}MB limit.",
                413,
            )
        chunks.append(chunk)
    return b"".join(chunks)


def _validate_docx_archive(data: bytes) -> None:
    """Verify the zip really contains a DOCX document and isn't a zip bomb."""
    try:
        with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
            entries = zf.infolist()
            if len(entries) > _MAX_DOCX_ENTRIES:
                raise AppError("INVALID_FILE_TYPE", "This DOCX archive contains too many entries.", 415)
            total_uncompressed = sum(info.file_size for info in entries)
            if total_uncompressed > settings.max_docx_uncompressed_bytes:
                raise AppError(
                    "FILE_TOO_LARGE",
                    "This DOCX expands beyond the safe processing limit.",
                    413,
                )
            names = set(zf.namelist())
            if "word/document.xml" not in names:
                raise AppError("INVALID_FILE_TYPE", "This file doesn't look like a valid DOCX.", 415)
    except AppError:
        raise
    except (zipfile.BadZipFile, OSError, ValueError):
        raise AppError("INVALID_FILE_TYPE", "This file doesn't look like a valid DOCX.", 415)


def validate_upload(filename: str, content_type: str | None, data: bytes) -> str:
    """Returns the validated extension, or raises AppError."""
    if not data:
        raise AppError("EMPTY_FILE", "The uploaded file is empty.", 400)

    if len(data) > settings.max_upload_size_bytes:
        raise AppError(
            "FILE_TOO_LARGE",
            f"File exceeds the {settings.max_upload_size_mb}MB limit.",
            413,
        )

    if not is_supported_extension(filename):
        raise AppError(
            "UNSUPPORTED_MEDIA_TYPE",
            "Only .pdf and .docx files are supported.",
            415,
        )

    ext = get_extension(filename)

    if ext == ".doc":
        raise AppError(
            "UNSUPPORTED_MEDIA_TYPE",
            "Legacy .doc files aren't supported — there's no safe parser for the binary format. Please upload .pdf or .docx.",
            415,
        )

    if not is_plausible_mime(filename, content_type):
        raise AppError("INVALID_FILE_TYPE", "The file's content type doesn't match its extension.", 415)

    # Magic-byte sniffing guards against a renamed file (e.g. a script renamed to resume.pdf)
    if ext == ".pdf" and not looks_like_pdf(data):
        raise AppError("INVALID_FILE_TYPE", "This file doesn't look like a valid PDF.", 415)
    if ext == ".docx":
        if not looks_like_zip_based_office(data):
            raise AppError("INVALID_FILE_TYPE", "This file doesn't look like a valid DOCX.", 415)
        _validate_docx_archive(data)

    return ext


def _extract_pdf(data: bytes) -> ParsedResume:
    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as e:
        logger.warning("PDF parse failure: %s", type(e).__name__)
        raise AppError("PARSE_FAILED", "Could not read this PDF — it may be corrupted or password-protected.", 422)

    if reader.is_encrypted:
        raise AppError("PARSE_FAILED", "This PDF is password-protected. Please upload an unprotected file.", 422)

    pages_text = []
    for page in reader.pages:
        try:
            pages_text.append(page.extract_text() or "")
        except Exception:
            pages_text.append("")  # one bad page shouldn't fail the whole document

    text = normalize_whitespace("\n".join(pages_text))
    page_count = len(reader.pages)

    if word_count(text) < 10:
        raise AppError(
            "EMPTY_OR_IMAGE_ONLY_PDF",
            "No readable text found in this PDF — it may be a scanned image. Try a text-based PDF or paste the resume text instead.",
            422,
        )

    return ParsedResume(text=text, file_type="pdf", page_count=page_count)


def _extract_docx(data: bytes) -> ParsedResume:
    try:
        doc = Document(io.BytesIO(data))
    except Exception as e:
        logger.warning("DOCX parse failure: %s", type(e).__name__)
        raise AppError("PARSE_FAILED", "Could not read this DOCX — it may be corrupted.", 422)

    parts = []

    for section in doc.sections:
        header = section.header
        if header is not None:
            for para in header.paragraphs:
                if para.text.strip():
                    parts.append(para.text)

    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text)

    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))

    for section in doc.sections:
        footer = section.footer
        if footer is not None:
            for para in footer.paragraphs:
                if para.text.strip():
                    parts.append(para.text)

    text = normalize_whitespace("\n".join(parts))

    if word_count(text) < 10:
        raise AppError(
            "EMPTY_OR_UNREADABLE_DOCX",
            "No readable text found in this DOCX file.",
            422,
        )

    return ParsedResume(text=text, file_type="docx", page_count=None)


def extract_resume_text(filename: str, content_type: str | None, data: bytes) -> ParsedResume:
    ext = validate_upload(filename, content_type, data)
    if ext == ".pdf":
        return _extract_pdf(data)
    if ext == ".docx":
        return _extract_docx(data)
    raise AppError("UNSUPPORTED_MEDIA_TYPE", "Only .pdf and .docx files are supported.", 415)
