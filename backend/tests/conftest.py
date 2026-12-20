import io
import os
import pytest

os.environ.setdefault("APP_ENV", "testing")

from app.core.middleware import rate_limiter

SAMPLE_RESUME_LINES = [
    "Mathi",
    "mathi.dev@email.com | +91 98765 43210",
    "",
    "SUMMARY",
    "Full stack developer with experience building web applications.",
    "",
    "EXPERIENCE",
    "Software Developer Intern - Example Co (Jan 2025 - Jun 2025)",
    "Built REST APIs serving over 500 requests per day using Node.js",
    "",
    "PROJECTS",
    "ResumeRadar - React, Node.js, MongoDB, Express.js",
    "",
    "EDUCATION",
    "B.E. Computer Science, Example University",
    "",
    "SKILLS",
    "JavaScript, React, Node.js, Express.js, MongoDB, Git, Python, REST APIs",
]

SAMPLE_JD = (
    "Full Stack Web Developer:\n"
    "- React, JavaScript, HTML5, CSS3\n"
    "- Node.js, Express.js\n"
    "- MongoDB or PostgreSQL\n"
    "- Git, GitHub, CI/CD"
)


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    rate_limiter.reset()
    yield
    rate_limiter.reset()


def _build_pdf_bytes(lines: list[str]) -> bytes:
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    y = 800
    for line in lines:
        c.drawString(50, y, line)
        y -= 18
    c.save()
    return buf.getvalue()


def _build_empty_pdf_bytes() -> bytes:
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.showPage()
    c.save()
    return buf.getvalue()


def _build_docx_bytes(lines: list[str]) -> bytes:
    from docx import Document

    buf = io.BytesIO()
    doc = Document()
    for line in lines:
        doc.add_paragraph(line)
    doc.save(buf)
    return buf.getvalue()


@pytest.fixture
def sample_pdf_bytes() -> bytes:
    return _build_pdf_bytes(SAMPLE_RESUME_LINES)


@pytest.fixture
def empty_pdf_bytes() -> bytes:
    return _build_empty_pdf_bytes()


@pytest.fixture
def sample_docx_bytes() -> bytes:
    return _build_docx_bytes(SAMPLE_RESUME_LINES)


@pytest.fixture
def sample_job_description() -> str:
    return SAMPLE_JD
