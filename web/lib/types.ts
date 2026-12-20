export interface ScoreBreakdown {
  skill_match: number;
  experience_relevance: number;
  projects: number;
  keyword_coverage: number;
  quantified_achievements: number;
  structure: number;
}

export interface ATSCheckItem {
  label: string;
  status: "passed" | "warning" | "failed";
  pass: boolean;
  reason: string;
}

export interface CareerPath {
  role: string;
  match_pct: number;
  key?: string | null;
}

export interface RewriteSuggestion {
  original: string;
  improved: string;
}

export interface InterviewQuestion {
  category: string;
  question: string;
  difficulty: string;
  hint: string;
}

export interface PortfolioRecommendation {
  name: string;
  problem: string;
  features: string;
  tech_stack: string[];
  difficulty: string;
  skills_demonstrated: string;
  why_helps: string;
  resume_bullet: string;
}

export interface SalaryRange {
  min: string | null;
  median: string | null;
  max: string | null;
  currency: string | null;
  why_range: string[];
  disclaimer: string | null;
  source: string;
}

export interface CourseItem {
  name: string;
  platform: string;
  skill: string;
  url: string;
}

export interface AnalysisMetadata {
  file_type: string | null;
  page_count: number | null;
  resume_characters: number;
  job_description_characters: number;
  processing_time_ms: number;
}

export interface AnalyzeResponse {
  success: boolean;
  ai_powered: boolean;
  resume_score: number;
  skill_match_percent: number;
  ats_score: number;
  score_msg: string;
  total_matched: number;
  total_missing: number;
  matched_skills: string[];
  missing_skills: string[];
  tips: string[];
  career_paths: CareerPath[];
  rewrite_suggestions: RewriteSuggestion[];
  interview_questions: InterviewQuestion[];
  salary_range: SalaryRange;
  portfolio_recommendations: PortfolioRecommendation[];
  ats_checklist: ATSCheckItem[];
  courses: CourseItem[];
  score_breakdown: ScoreBreakdown;
  metadata: AnalysisMetadata;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  ai_configured: boolean;
  supabase_configured: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthConfigResponse {
  supabase_configured: boolean;
  auth_mode: "supabase" | "local_jwt" | string;
  supabase_url: string | null;
  supabase_anon_key: string | null;
}

export interface AuthResponse {
  success: boolean;
  token: string | null;
  token_type: string;
  auth_mode: string;
  user: AuthUser;
  email_confirmation_required: boolean;
}

export interface ExperienceItem {
  title: string;
  company: string;
  dates: string;
  desc: string;
  bullets: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  details: string;
}

export interface ProjectItem {
  name: string;
  tech_stack: string;
  link: string;
  desc: string;
}

export interface ResumeBuilderData {
  full_name: string;
  role: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: string[];
  certifications: string[];
}

export interface StoredScan {
  id: string;
  createdAt: string;
  targetRole: string;
  sourceLabel: string;
  result: AnalyzeResponse;
}
