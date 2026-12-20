import re
from pydantic import BaseModel, Field, field_validator

EMAIL_FORMAT_RE = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


class ExperienceItem(BaseModel):
    title: str = Field(default="", max_length=200)
    company: str = Field(default="", max_length=200)
    dates: str = Field(default="", max_length=120)
    desc: str = Field(default="", max_length=2000)
    bullets: list[str] = Field(default_factory=list, max_length=15)


class EducationItem(BaseModel):
    degree: str = Field(default="", max_length=200)
    institution: str = Field(default="", max_length=200)
    year: str = Field(default="", max_length=40)
    details: str = Field(default="", max_length=500)


class ProjectItem(BaseModel):
    name: str = Field(default="", max_length=200)
    tech_stack: str = Field(default="", max_length=300)
    link: str = Field(default="", max_length=300)
    desc: str = Field(default="", max_length=1500)


class EnhanceSummaryRequest(BaseModel):
    name: str = Field(default="", max_length=150)
    role: str = Field(default="", max_length=200)
    summary: str = Field(default="", max_length=3000)
    skills: list[str] = Field(default_factory=list, max_length=60)
    experience: list[ExperienceItem] = Field(default_factory=list, max_length=20)


class RewriteBulletRequest(BaseModel):
    bullet: str = Field(..., max_length=1000)
    role: str = Field(default="", max_length=200)
    context: str = Field(default="", max_length=1500)


class AnalyzeTextRequest(BaseModel):
    resume_text: str = Field(..., min_length=1, max_length=60000)
    job_description: str = Field(..., min_length=1, max_length=40000)
    include_ats: bool = True
    include_courses: bool = True
    include_career_paths: bool = True
    include_rewriter: bool = False
    include_interview_questions: bool = False


class ResumeExportRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=150)
    role: str = Field(default="", max_length=200)
    email: str = Field(default="", max_length=200)
    phone: str = Field(default="", max_length=60)
    location: str = Field(default="", max_length=200)
    linkedin: str = Field(default="", max_length=300)
    github: str = Field(default="", max_length=300)
    summary: str = Field(default="", max_length=3000)
    experience: list[ExperienceItem] = Field(default_factory=list, max_length=20)
    education: list[EducationItem] = Field(default_factory=list, max_length=10)
    projects: list[ProjectItem] = Field(default_factory=list, max_length=15)
    skills: list[str] = Field(default_factory=list, max_length=80)
    certifications: list[str] = Field(default_factory=list, max_length=30)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email = v.strip().lower()
        if not EMAIL_FORMAT_RE.match(email):
            raise ValueError("Invalid email address.")
        return email


class SignUpRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=8, max_length=256)
    name: str | None = Field(default=None, max_length=120)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email = v.strip().lower()
        if not EMAIL_FORMAT_RE.match(email):
            raise ValueError("Invalid email address.")
        return email
