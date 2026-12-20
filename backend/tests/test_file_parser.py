import pytest
from app.core.errors import AppError
from app.services.file_parser import extract_resume_text


def test_valid_pdf_extraction(sample_pdf_bytes):
    result = extract_resume_text("resume.pdf", "application/pdf", sample_pdf_bytes)
    assert result.file_type == "pdf"
    assert "Mathi" in result.text
    assert result.page_count == 1


def test_valid_docx_extraction(sample_docx_bytes):
    result = extract_resume_text("resume.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", sample_docx_bytes)
    assert result.file_type == "docx"
    assert "Mathi" in result.text


def test_empty_image_only_pdf_rejected(empty_pdf_bytes):
    with pytest.raises(AppError) as exc:
        extract_resume_text("scan.pdf", "application/pdf", empty_pdf_bytes)
    assert exc.value.code == "EMPTY_OR_IMAGE_ONLY_PDF"


def test_invalid_file_rejected():
    with pytest.raises(AppError) as exc:
        extract_resume_text("resume.pdf", "application/pdf", b"not actually a pdf")
    assert exc.value.code == "INVALID_FILE_TYPE"


def test_empty_file_rejected():
    with pytest.raises(AppError) as exc:
        extract_resume_text("resume.pdf", "application/pdf", b"")
    assert exc.value.code == "EMPTY_FILE"


def test_unsupported_file_type_rejected(sample_pdf_bytes):
    with pytest.raises(AppError) as exc:
        extract_resume_text("resume.txt", "text/plain", sample_pdf_bytes)
    assert exc.value.code == "UNSUPPORTED_MEDIA_TYPE"


def test_legacy_doc_rejected_clearly():
    with pytest.raises(AppError) as exc:
        extract_resume_text("resume.doc", "application/msword", b"some bytes")
    assert exc.value.code == "UNSUPPORTED_MEDIA_TYPE"
    assert "doc" in exc.value.message.lower()


def test_oversized_upload_rejected(sample_pdf_bytes):
    # Default limit is 5MB; pad well past it.
    big = sample_pdf_bytes + b"0" * (6 * 1024 * 1024)
    with pytest.raises(AppError) as exc:
        extract_resume_text("resume.pdf", "application/pdf", big)
    assert exc.value.code == "FILE_TOO_LARGE"
