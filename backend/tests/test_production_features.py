import io
import zipfile

from fastapi.testclient import TestClient

from app.main import app
from app.services import scoring
from app.utils.text import contains_token

client = TestClient(app)


def test_analyze_text_endpoint_works(sample_job_description):
    resume_text = (
        "Alex Dev | alex@example.com | +1 415 555 0199\n"
        "SUMMARY\nFull stack engineer building React and Node.js applications.\n"
        "EXPERIENCE\nBuilt APIs serving 5000 requests per day with Node.js and Express.js.\n"
        "PROJECTS\nCloud Platform using React, MongoDB, Git.\n"
        "EDUCATION\nB.E. Computer Science\n"
        "SKILLS\nJavaScript, React, Node.js, Express.js, MongoDB, Git"
    )
    res = client.post(
        "/analyze-text",
        json={
            "resume_text": resume_text,
            "job_description": sample_job_description,
            "include_interview_questions": True,
            "include_rewriter": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["metadata"]["file_type"] == "text"
    assert len(data["interview_questions"]) > 0
    assert isinstance(data["interview_questions"][0], dict)
    assert "portfolio_recommendations" in data
    assert data["salary_range"]["median"] is not None


def test_resume_extract_endpoint(sample_docx_bytes):
    res = client.post(
        "/api/resume/extract",
        files={
            "resume": (
                "resume.docx",
                sample_docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["file_type"] == "docx"
    assert data["word_count"] > 10
    assert "React" in data["text"]


def test_fake_zip_renamed_to_docx_rejected(sample_job_description):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("not_a_resume.txt", "hello world " * 20)
    res = client.post(
        "/analyze",
        files={
            "resume": (
                "resume.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"job_description": sample_job_description},
    )
    assert res.status_code == 415
    assert res.json()["success"] is False


def test_export_docx_returns_valid_docx():
    res = client.post(
        "/api/resume/export-docx",
        json={
            "full_name": "Alex Chen",
            "role": "Senior Backend Engineer",
            "email": "alex@example.com",
            "phone": "+1 415 555 0100",
            "summary": "Backend engineer specializing in Python and distributed systems.",
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            "experience": [
                {
                    "title": "Senior Engineer",
                    "company": "Acme Corp",
                    "dates": "2022 - Present",
                    "bullets": ["Reduced p99 latency by 40% across 20 microservices."],
                }
            ],
            "education": [{"degree": "B.S. Computer Science", "institution": "State University", "year": "2020"}],
            "projects": [{"name": "ResumeRadar", "tech_stack": "FastAPI, React", "desc": "Built ATS analyzer."}],
            "certifications": ["AWS Solutions Architect"],
        },
    )
    assert res.status_code == 200
    assert "wordprocessingml.document" in res.headers["content-type"]
    assert "attachment;" in res.headers["content-disposition"]
    with zipfile.ZipFile(io.BytesIO(res.content), "r") as zf:
        assert "word/document.xml" in zf.namelist()


def test_security_headers_and_request_id():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("x-request-id")


def test_education_check_does_not_false_match_word_be():
    resume = "I want to be a great software developer who can be reliable and build things."
    checklist = scoring.build_ats_checklist(resume)
    edu = next(c for c in checklist if c.label == "Education Section")
    assert edu.passed is False


def test_contains_token_punctuation_boundaries():
    assert contains_token("experience with .net and c++", ".net") is True
    assert contains_token("experience with c++ and ci/cd", "c++") is True
    assert contains_token("javascript and java", "java") is True
    assert contains_token("javascript only", "java") is False
    assert contains_token("visited foo.netscape today", ".net") is False
