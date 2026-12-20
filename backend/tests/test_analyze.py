from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_valid_analyze_request(sample_pdf_bytes, sample_job_description):
    res = client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"job_description": sample_job_description},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert 0 <= body["resume_score"] <= 100
    assert 0 <= body["ats_score"] <= 100
    assert 0 <= body["skill_match_percent"] <= 100
    assert body["salary_range"]["source"] in ("market_data_2026", "not_available")
    assert "min" in body["salary_range"]
    assert body["metadata"]["resume_characters"] > 0


def test_missing_resume_returns_error(sample_job_description):
    res = client.post("/analyze", data={"job_description": sample_job_description})
    assert res.status_code in (400, 422)
    body = res.json()
    assert body["success"] is False
    assert "error" in body


def test_missing_job_description_returns_error(sample_pdf_bytes):
    res = client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
    )
    assert res.status_code in (400, 422)
    assert res.json()["success"] is False


def test_invalid_resume_file_rejected(sample_job_description):
    res = client.post(
        "/analyze",
        files={"resume": ("resume.pdf", b"not a pdf", "application/pdf")},
        data={"job_description": sample_job_description},
    )
    assert res.status_code == 415
    assert res.json()["success"] is False


def test_ai_unavailable_still_returns_deterministic_analysis(sample_pdf_bytes, sample_job_description, monkeypatch):
    monkeypatch.setattr("app.config.settings.ai_provider", "none")
    res = client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"job_description": sample_job_description},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["ai_powered"] is False
    assert body["success"] is True  # analysis still works without AI


def test_optional_flags_respected(sample_pdf_bytes, sample_job_description):
    res = client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={
            "job_description": sample_job_description,
            "include_career_paths": "false",
            "include_courses": "false",
        },
    )
    body = res.json()
    assert body["career_paths"] == []
    assert body["courses"] == []


def test_consistent_error_format(sample_job_description):
    res = client.post("/analyze", data={"job_description": sample_job_description})
    body = res.json()
    assert set(body.keys()) == {"success", "error"}
    assert set(body["error"].keys()) == {"code", "message"}


def test_unknown_route_returns_404_json():
    res = client.get("/not-a-real-route")
    assert res.status_code == 404
    body = res.json()
    assert body["success"] is False
