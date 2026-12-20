from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str = "development"
    ai_configured: bool = False
    supabase_configured: bool = False


class CareerPath(BaseModel):
    role: str
    match_pct: int
    key: str | None = None


class RewriteSuggestion(BaseModel):
    original: str
    improved: str


class InterviewQuestion(BaseModel):
    category: str
    question: str
    difficulty: str
    hint: str


class PortfolioRecommendation(BaseModel):
    name: str
    problem: str
    features: str
    tech_stack: list[str] = Field(default_factory=list)
    difficulty: str
    skills_demonstrated: str
    why_helps: str
    resume_bullet: str


class SalaryRange(BaseModel):
    min: str | None = None
    median: str | None = None
    max: str | None = None
    currency: str | None = None
    why_range: list[str] = Field(default_factory=list)
    disclaimer: str | None = None
    source: str = "not_available"


class Course(BaseModel):
    name: str
    platform: str
    skill: str
    url: str


class AnalysisMetadata(BaseModel):
    file_type: str | None = None
    page_count: int | None = None
    resume_characters: int
    job_description_characters: int
    processing_time_ms: int


class ScoreBreakdown(BaseModel):
    skill_match: int
    experience_relevance: int
    projects: int
    keyword_coverage: int
    quantified_achievements: int
    structure: int


class AnalyzeResponse(BaseModel):
    success: bool = True
    ai_powered: bool
    resume_score: int
    skill_match_percent: int
    ats_score: int
    score_msg: str
    total_matched: int
    total_missing: int
    matched_skills: list[str]
    missing_skills: list[str]
    tips: list[str]
    career_paths: list[CareerPath]
    rewrite_suggestions: list[RewriteSuggestion]
    interview_questions: list[InterviewQuestion]
    salary_range: SalaryRange
    portfolio_recommendations: list[PortfolioRecommendation] = Field(default_factory=list)
    ats_checklist: list[dict]  # kept as dict to emit "pass" (reserved word) cleanly
    courses: list[Course]
    score_breakdown: ScoreBreakdown
    metadata: AnalysisMetadata


class ExtractResumeResponse(BaseModel):
    success: bool = True
    text: str
    file_type: str
    page_count: int | None = None
    characters: int
    word_count: int


class EnhanceSummaryResponse(BaseModel):
    success: bool = True
    enhanced_summary: str


class RewriteBulletResponse(BaseModel):
    success: bool = True
    improved: str


class AuthConfigResponse(BaseModel):
    supabase_configured: bool
    auth_mode: str
    supabase_url: str | None = None
    supabase_anon_key: str | None = None


class AuthUser(BaseModel):
    id: str
    email: str
    name: str


class AuthResponse(BaseModel):
    success: bool = True
    token: str | None = None
    token_type: str = "bearer"
    auth_mode: str
    user: AuthUser
    email_confirmation_required: bool = False
