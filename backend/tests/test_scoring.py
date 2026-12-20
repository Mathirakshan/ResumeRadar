from app.services import scoring


def test_perfect_skill_match():
    matched = ["Python", "React", "SQL"]
    jd_skills = ["Python", "React", "SQL"]
    assert scoring.compute_skill_match_percent(matched, jd_skills) == 100


def test_zero_skill_match():
    assert scoring.compute_skill_match_percent([], ["Python", "React"]) == 0


def test_partial_match():
    matched = ["Python"]
    jd_skills = ["Python", "React", "SQL", "Docker"]
    assert scoring.compute_skill_match_percent(matched, jd_skills) == 25


def test_no_jd_skills_detected_does_not_crash():
    assert scoring.compute_skill_match_percent([], []) == 0


def test_ats_checklist_bounds():
    resume = "Mathi mathi@email.com\nSKILLS\nPython, React\nEDUCATION\nB.E. Computer Science"
    checklist = scoring.build_ats_checklist(resume)
    score = scoring.compute_ats_score(checklist)
    assert 0 <= score <= 100


def test_resume_score_bounds_0_to_100():
    breakdown = scoring.ScoreBreakdown(
        skill_match=100, experience_relevance=100, projects=100,
        keyword_coverage=100, quantified_achievements=100, structure=100,
    )
    assert scoring.compute_resume_score(breakdown) == 100

    breakdown_zero = scoring.ScoreBreakdown(
        skill_match=0, experience_relevance=0, projects=0,
        keyword_coverage=0, quantified_achievements=0, structure=0,
    )
    assert scoring.compute_resume_score(breakdown_zero) == 0


def test_score_breakdown_consistency():
    resume = (
        "Mathi mathi@email.com\n"
        "SKILLS\nPython, React\n"
        "EXPERIENCE\nBuilt a system serving 500 requests per day\n"
        "PROJECTS\nResumeRadar\n"
        "EDUCATION\nB.E. Computer Science"
    )
    breakdown = scoring.compute_score_breakdown(resume, skill_match_percent=80, matched_skills=["Python", "React"])
    resume_score = scoring.compute_resume_score(breakdown)
    assert 0 <= resume_score <= 100
    assert breakdown.skill_match == 80  # skill_match passes through unchanged
    assert breakdown.quantified_achievements > 50  # "500 requests per day" should be detected
