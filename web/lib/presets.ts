import type { ResumeBuilderData } from "@/lib/types";

export interface RolePreset {
  id: string;
  title: string;
  company: string;
  description: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "web",
    title: "Full Stack Developer",
    company: "Vercel / Linear",
    description: `Role: Full Stack Developer
Requirements:
- Strong frontend experience with React, Next.js, TypeScript, HTML5, CSS3, and Tailwind CSS.
- Backend engineering with Node.js, Express.js, or Python (FastAPI) and REST APIs.
- Relational and document databases: PostgreSQL, MongoDB, and Redis caching.
- Git, GitHub, CI/CD pipelines, Docker containerization, and cloud deployment.`,
  },
  {
    id: "be",
    title: "Backend Developer",
    company: "Stripe / DoorDash",
    description: `Role: Backend Developer
Requirements:
- Production backend systems using Python (FastAPI), Node.js, or Go.
- API design: REST APIs, GraphQL, rate limiting, and resilient microservices.
- Databases & caching: PostgreSQL, Redis, query optimization, and schema design.
- Cloud & DevOps: Docker, Kubernetes, AWS, CI/CD, and observability.`,
  },
  {
    id: "fe",
    title: "Frontend Engineer",
    company: "Figma / Canva",
    description: `Role: Frontend Engineer
Requirements:
- Deep expertise in React, Next.js, TypeScript, JavaScript, HTML5, and CSS3.
- Design systems with Tailwind CSS, accessible UI primitives, and responsive layouts.
- State management (Redux / Zustand), performance profiling, and testing.
- Collaboration with designers using Figma and modern Git workflows.`,
  },
  {
    id: "aiml",
    title: "AI / ML Engineer",
    company: "OpenAI / Anthropic",
    description: `Role: AI / ML Engineer
Requirements:
- Strong Python, PyTorch, TensorFlow, NLP, and Machine Learning fundamentals.
- Experience with LLMs, Hugging Face, RAG pipelines, and prompt evaluation.
- Model serving with FastAPI, Docker, Kubernetes, and CI/CD automation.
- SQL, Pandas, NumPy, and cloud compute (AWS / GCP).`,
  },
  {
    id: "devops",
    title: "DevOps Engineer",
    company: "Datadog / GitHub",
    description: `Role: DevOps Engineer
Requirements:
- Cloud infrastructure across AWS, Azure, or GCP using Terraform and IaC.
- Container orchestration with Docker, Kubernetes, Linux, and Bash scripting.
- CI/CD pipelines with GitHub Actions, Jenkins, and automated release workflows.
- Monitoring, security hardening, and high-availability SRE practices.`,
  },
  {
    id: "da",
    title: "Data Analyst",
    company: "Airbnb / Razorpay",
    description: `Role: Data Analyst
Requirements:
- Advanced SQL, Python, Pandas, NumPy, and Excel for data wrangling.
- Dashboarding and BI reporting with Power BI and Tableau.
- Statistical analysis, A/B testing, and KPI storytelling for stakeholders.
- Experience collaborating with engineering and product teams.`,
  },
];

export const SAMPLE_RESUME_TEXT = `Alex Chen
alex.chen@example.com | +1 (415) 555-0194 | San Francisco, CA | github.com/alexchen

SUMMARY
Full stack software engineer with 5+ years of experience building scalable web applications, REST APIs, and cloud platforms serving over 200,000 monthly active users.

EXPERIENCE
Senior Software Engineer — CloudScale Inc. (2022 - Present)
- Architected FastAPI and PostgreSQL microservices handling 45,000 requests per day, cutting p99 latency by 38%.
- Built responsive React, Next.js, and TypeScript dashboards that improved onboarding conversion by 22%.
- Automated Docker and GitHub Actions CI/CD pipelines, reducing release cycle time by 60%.

Software Engineer — NovaApps (2020 - 2022)
- Developed Node.js and Express.js APIs backed by MongoDB and Redis caching for 80,000 users.
- Designed automated testing suites and collaborated across product and design teams using Git and Agile.

PROJECTS
ResumeRadar Platform — Next.js, TypeScript, FastAPI, PostgreSQL, Docker
- Engineered an ATS resume analyzer and live DOCX resume builder with explainable skill scoring.

EDUCATION
B.Tech in Computer Science — National Institute of Technology (2020)

SKILLS
Python, FastAPI, JavaScript, TypeScript, React, Next.js, Node.js, Express.js, PostgreSQL, MongoDB, Redis, Docker, AWS, Git, GitHub Actions, CI/CD, Tailwind CSS, REST APIs

CERTIFICATIONS
AWS Certified Solutions Architect – Associate`;

export const DEFAULT_BUILDER_DATA: ResumeBuilderData = {
  full_name: "Alex Chen",
  role: "Senior Full Stack Engineer",
  email: "alex.chen@example.com",
  phone: "+1 (415) 555-0194",
  location: "San Francisco, CA",
  linkedin: "linkedin.com/in/alexchen",
  github: "github.com/alexchen",
  summary:
    "Product-focused Full Stack Engineer with 5+ years delivering high-throughput web platforms using React, Next.js, TypeScript, Python (FastAPI), and PostgreSQL. Proven track record shipping measurable latency, reliability, and conversion gains.",
  experience: [
    {
      title: "Senior Software Engineer",
      company: "CloudScale Inc.",
      dates: "2022 – Present · San Francisco, CA",
      desc: "",
      bullets: [
        "Architected FastAPI and Redis services processing 45k+ daily requests, reducing p99 latency by 38%.",
        "Built accessible React, Next.js, and Tailwind CSS workflows that lifted onboarding conversion by 22%.",
      ],
    },
    {
      title: "Software Engineer",
      company: "NovaApps",
      dates: "2020 – 2022 · Remote",
      desc: "",
      bullets: [
        "Engineered Node.js and PostgreSQL APIs supporting 80,000 active users with 99.95% uptime.",
        "Implemented Docker-based CI/CD pipelines in GitHub Actions, cutting deployment time by 60%.",
      ],
    },
  ],
  projects: [
    {
      name: "ResumeRadar AI",
      tech_stack: "Next.js, TypeScript, FastAPI, Docker",
      link: "github.com/alexchen/resumeradar",
      desc: "Built an ATS diagnostic platform and single-column DOCX resume generator with explainable scoring.",
    },
  ],
  education: [
    {
      degree: "B.Tech in Computer Science",
      institution: "National Institute of Technology",
      year: "2020",
      details: "GPA: 8.9/10",
    },
  ],
  skills: [
    "TypeScript",
    "React",
    "Next.js",
    "Tailwind CSS",
    "Python",
    "FastAPI",
    "Node.js",
    "PostgreSQL",
    "Redis",
    "Docker",
    "AWS",
    "GitHub Actions",
  ],
  certifications: ["AWS Certified Solutions Architect – Associate"],
};
