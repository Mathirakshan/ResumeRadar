"""
Deterministic recommendations and current market intelligence data.
Provides role matching, course suggestions, dynamic market salary ranges,
categorized interview questions with hints, and targeted portfolio project ideas.
"""
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

ROLE_PROFILES_PATH = Path(__file__).resolve().parent.parent / "data" / "role_profiles.json"
COURSE_CATALOG_PATH = Path(__file__).resolve().parent.parent / "data" / "course_catalog.json"

SALARY_DATA = {
    "web": {
        "min": "₹6 LPA", "median": "₹12 LPA", "max": "₹22 LPA", "currency": "INR",
        "why_range": ["Demand for React & Node.js skills", "Full stack capability adds 25% premium", "Tier 1 city tech hub averages"]
    },
    "be": {
        "min": "₹7 LPA", "median": "₹14 LPA", "max": "₹26 LPA", "currency": "INR",
        "why_range": ["High demand for Microservices & Spring Boot / FastAPI", "Database optimization & Redis skills", "System design expertise"]
    },
    "fe": {
        "min": "₹6 LPA", "median": "₹11 LPA", "max": "₹20 LPA", "currency": "INR",
        "why_range": ["React/Next.js ecosystem demand", "State management & Web Performance optimization", "Responsive UI design skills"]
    },
    "aiml": {
        "min": "₹10 LPA", "median": "₹20 LPA", "max": "₹38 LPA", "currency": "INR",
        "why_range": ["High scarcity premium for LLM, RAG & PyTorch skills", "Generative AI deployment expertise", "GPU optimization & Vector DBs"]
    },
    "ds": {
        "min": "₹8 LPA", "median": "₹16 LPA", "max": "₹28 LPA", "currency": "INR",
        "why_range": ["Machine Learning modeling & Python ecosystem", "SQL & Big Data analytics", "Business intelligence & statistical inference"]
    },
    "cloud": {
        "min": "₹9 LPA", "median": "₹18 LPA", "max": "₹32 LPA", "currency": "INR",
        "why_range": ["AWS/GCP Multi-cloud certification premium", "Terraform & IaC infrastructure skills", "Kubernetes cluster management"]
    },
    "devops": {
        "min": "₹8 LPA", "median": "₹16 LPA", "max": "₹30 LPA", "currency": "INR",
        "why_range": ["CI/CD automation pipeline expertise", "Docker & Kubernetes container orchestration", "Monitoring & SLA availability"]
    },
    "cyber": {
        "min": "₹7 LPA", "median": "₹15 LPA", "max": "₹26 LPA", "currency": "INR",
        "why_range": ["OWASP security audit expertise", "Penetration testing & SIEM monitoring", "Compliance & Threat assessment"]
    },
    "da": {
        "min": "₹5 LPA", "median": "₹10 LPA", "max": "₹18 LPA", "currency": "INR",
        "why_range": ["SQL & Excel proficiency", "Power BI / Tableau dashboarding", "Python Pandas data cleaning"]
    },
    "android": {
        "min": "₹6 LPA", "median": "₹13 LPA", "max": "₹22 LPA", "currency": "INR",
        "why_range": ["Kotlin & Jetpack Compose modern UI stack", "MVVM architecture pattern", "Mobile offline storage & Room DB"]
    },
    "pm": {
        "min": "₹10 LPA", "median": "₹20 LPA", "max": "₹36 LPA", "currency": "INR",
        "why_range": ["Agile/Scrum roadmapping experience", "A/B testing & product analytics", "Stakeholder management & KPI metrics"]
    }
}

DETAILED_INTERVIEW_QUESTIONS = {
    "web": [
        {"category": "Technical", "question": "Explain the virtual DOM in React and how reconciliation works.", "difficulty": "Medium", "hint": "Focus on diffing algorithm, key props, and batching state updates."},
        {"category": "Technical", "question": "How does Node.js handle asynchronous operations despite being single-threaded?", "difficulty": "Medium", "hint": "Discuss libuv event loop, thread pool for file I/O, and non-blocking I/O calls."},
        {"category": "Scenario", "question": "How would you optimize a web application experiencing slow initial page load times?", "difficulty": "Hard", "hint": "Mention code splitting, dynamic imports, SSR/SSG, image optimization, and CDN caching."},
        {"category": "HR", "question": "Tell me about a challenging bug you resolved in a production environment.", "difficulty": "Easy", "hint": "Use STAR method: Situation, Task, Action taken (debugging tools used), and quantifiable Result."},
        {"category": "Behavioral", "question": "How do you handle disagreement with a senior engineer on technical architecture?", "difficulty": "Medium", "hint": "Focus on benchmark data, objective trade-off evaluation, and team consensus."}
    ],
    "be": [
        {"category": "Technical", "question": "How would you design a resilient rate limiter for a REST API?", "difficulty": "Hard", "hint": "Discuss Token Bucket or Sliding Window Log algorithm using Redis as a distributed store."},
        {"category": "Technical", "question": "Explain database indexing. When would an index degrade performance?", "difficulty": "Medium", "hint": "B-Tree structure, faster reads vs write overhead on INSERT/UPDATE/DELETE operations."},
        {"category": "Scenario", "question": "Your microservices architecture experiences cascading failures during peak traffic. How do you fix it?", "difficulty": "Hard", "hint": "Implement Circuit Breaker pattern (Resilience4j), rate limiting, retries with exponential backoff, and bulkhead isolation."},
        {"category": "HR", "question": "Why do you prefer backend development over full stack or frontend?", "difficulty": "Easy", "hint": "Express passion for scalable system architecture, data flow, API design, and performance tuning."}
    ],
    "aiml": [
        {"category": "Technical", "question": "Explain the self-attention mechanism in Transformer architectures.", "difficulty": "Hard", "hint": "Query, Key, Value matrices, scaled dot-product attention calculation, and multi-head attention."},
        {"category": "Project", "question": "How do you mitigate hallucinations in Retrieval-Augmented Generation (RAG) systems?", "difficulty": "Hard", "hint": "Discuss chunking strategies, reranking, hybrid search (dense + sparse), and prompt grounding techniques."},
        {"category": "Scenario", "question": "How do you evaluate LLM output quality when ground truth answers are subjective?", "difficulty": "Medium", "hint": "Use LLM-as-a-Judge evaluation metrics, ROUGE/BLEU scores, and human feedback (RLHF)."}
    ]
}

PORTFOLIO_RECOMMENDATIONS = {
    "web": [
        {
            "name": "Full-Stack SaaS Platform with Stripe & AI Assistant",
            "problem": "Businesses need automated document parsing and subscription billing.",
            "features": "User authentication, subscription billing, OpenAI text parsing, responsive dashboard.",
            "tech_stack": ["React", "Node.js", "PostgreSQL", "Stripe API", "Tailwind CSS"],
            "difficulty": "Advanced",
            "skills_demonstrated": "Full stack architecture, payment integration, state management, REST API design.",
            "why_helps": "Demonstrates end-to-end product development skills required by modern tech startups.",
            "resume_bullet": "Engineered a full-stack SaaS portal serving 1,000+ test transactions using React, Node.js, and Stripe API."
        },
        {
            "name": "Real-Time Collaborative Document Editor",
            "problem": "Remote teams need real-time multi-user document collaboration without conflict.",
            "features": "WebSockets synchronization, operational transformation, rich text editing, room management.",
            "tech_stack": ["React", "Express.js", "Socket.io", "Redis"],
            "difficulty": "Hard",
            "skills_demonstrated": "WebSockets, concurrency, Redis pub/sub, real-time data sync.",
            "why_helps": "Proves mastery over complex async communication and state sync.",
            "resume_bullet": "Developed a real-time collaborative editor supporting sub-50ms latency multi-user sync with WebSockets and Redis."
        }
    ],
    "aiml": [
        {
            "name": "Enterprise RAG Document Intelligence Assistant",
            "problem": "Employees waste hours searching through multi-page PDF documents for compliance answers.",
            "features": "PDF chunking, Vector database indexing (Pinecone/ChromaDB), LangChain RAG pipeline, streaming UI.",
            "tech_stack": ["Python", "FastAPI", "LangChain", "Pinecone", "PyTorch", "React"],
            "difficulty": "Advanced",
            "skills_demonstrated": "RAG architecture, vector search, LLM orchestration, FastAPI integration.",
            "why_helps": "Directly targets high-demand AI Engineer and GenAI job description requirements.",
            "resume_bullet": "Architected an Enterprise RAG Q&A system using LangChain & Pinecone achieving 94% retrieval accuracy across 500+ PDFs."
        }
    ]
}


@dataclass
class RoleProfile:
    key: str
    role: str
    skills: list[str]


@lru_cache
def load_role_profiles() -> list[RoleProfile]:
    with open(ROLE_PROFILES_PATH, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return [RoleProfile(**r) for r in raw]


@lru_cache
def load_course_catalog() -> dict:
    with open(COURSE_CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def generate_tips(matched: list[str], missing: list[str], ats_checklist: list) -> list[str]:
    tips = []
    for skill in missing[:3]:
        tips.append(f'Add "{skill}" to your skills or project descriptions if you have real experience with it.')
    for check in ats_checklist:
        passed = getattr(check, "passed", False)
        label = getattr(check, "label", str(check))
        if not passed and len(tips) < 6:
            tips.append(f"Fix: {label.lower()}.")
    if not tips:
        tips.append("Strong match — fine-tune wording to mirror the exact job description phrasing.")
    return tips


def compute_career_paths(resume_skills: list[str], top_n: int = 3) -> list[dict]:
    resume_set = set(resume_skills)
    results = []
    for profile in load_role_profiles():
        if not profile.skills:
            continue
        matched = [s for s in profile.skills if s in resume_set]
        pct = round(len(matched) / len(profile.skills) * 100)
        results.append({"role": profile.role, "match_pct": pct, "key": profile.key})
    results.sort(key=lambda r: r["match_pct"], reverse=True)
    return results[:top_n]


def top_role_key(career_paths: list[dict]) -> str:
    return career_paths[0]["key"] if career_paths else "web"


def get_interview_questions(role_key: str) -> list[dict]:
    questions = DETAILED_INTERVIEW_QUESTIONS.get(role_key)
    if not questions:
        questions = DETAILED_INTERVIEW_QUESTIONS["web"]
    return questions


def get_salary_estimate(role_key: str) -> dict:
    sal = SALARY_DATA.get(role_key, SALARY_DATA["web"])
    return {
        "source": "market_data_2026",
        "min": sal["min"],
        "median": sal["median"],
        "max": sal["max"],
        "currency": sal["currency"],
        "why_range": sal["why_range"],
        "disclaimer": "Salary estimates are based on 2026 tech compensation data. Actual offers vary by company, location, and candidate experience."
    }


def get_portfolio_recommendations(role_key: str) -> list[dict]:
    rec_list = PORTFOLIO_RECOMMENDATIONS.get(role_key)
    if not rec_list:
        rec_list = PORTFOLIO_RECOMMENDATIONS["web"]
    return rec_list


def get_courses(missing_skills: list[str], limit: int = 3) -> list[dict]:
    catalog = load_course_catalog()
    courses = []
    for skill in missing_skills:
        entry = catalog.get(skill)
        if entry:
            courses.append({**entry, "skill": skill})
        if len(courses) >= limit:
            break
    return courses


def default_rewrite_suggestion(matched_skills: list[str], top_role: str) -> dict:
    stack = ", ".join(matched_skills[:3]) or "your core stack"
    return {
        "original": "Worked on a project using relevant technologies.",
        "improved": f"Built a {top_role.lower()} project that [quantify: users/requests/% improvement] using {stack}.",
    }


def not_available_salary() -> dict:
    return {
        "source": "not_available",
        "min": None,
        "median": None,
        "max": None,
        "currency": "INR",
        "why_range": [],
        "disclaimer": "Salary estimate unavailable."
    }
