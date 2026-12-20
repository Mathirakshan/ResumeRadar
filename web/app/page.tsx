"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import {
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiFileEditLine,
  RiHistoryLine,
  RiLock2Line,
  RiRadarLine,
  RiShieldCheckLine,
  RiSparklingLine,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { LinkButton } from "@/components/base/buttons/link-button";
import { ProgressBar } from "@/components/base/progress/progress";
import { toast } from "@/components/base/toast/toast";
import { AppShell } from "@/components/resumeradar/app-shell";
import { HeroRadar } from "@/components/resumeradar/hero-radar";
import {
  Reveal,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from "@/components/resumeradar/motion-primitives";
import { loadScans, setActiveScanId } from "@/lib/storage";
import type { StoredScan } from "@/lib/types";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const SAMPLE_REWRITTEN_BULLET =
  "Architected high-throughput APIs serving 45k+ daily requests, slashing p99 latency by 38% across global deployments.";

const MARQUEE_ITEMS = [
  "Full Stack Engineer",
  "AI / ML Engineer",
  "Backend Developer",
  "Frontend Architect",
  "Cloud & DevOps",
  "Data Scientist",
  "Product Manager",
  "Android Developer",
  "Cybersecurity Analyst",
  "Data Analyst",
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload or Paste",
    description:
      "Drop a PDF or Word resume — or paste plain text. Every file is checked securely in memory and never stored.",
    icon: RiUploadCloud2Line,
  },
  {
    step: "02",
    title: "Match & Diagnose",
    description:
      "Benchmark against any job posting with a clear 6-factor score, 12-point ATS checklist, and exact skill gap map.",
    icon: RiRadarLine,
  },
  {
    step: "03",
    title: "Polish & Export",
    description:
      "Upgrade weak bullet points, preview a clean single-column layout live, and download a recruiter-ready .docx or PDF.",
    icon: RiDownload2Line,
  },
];

export default function HomePage() {
  const [scans, setScans] = useState<StoredScan[]>([]);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const radarY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  useEffect(() => {
    setScans(loadScans());
  }, []);

  const copyBullet = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_REWRITTEN_BULLET);
      toast.success("Example bullet copied");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  return (
    <AppShell>
      {/* ── Flagship Motion Hero ──────────────────────────────────────── */}
      <section
        ref={heroRef}
        className="relative overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default px-4 py-7 shadow-card sm:px-10 sm:py-14 lg:px-14 lg:py-16"
      >
        {/* Scroll-linked atmospheric grid & soft aura */}
        <motion.div
          aria-hidden
          style={{ y: glowY }}
          className="pointer-events-none absolute inset-0 rr-grid-bg opacity-45 [mask-image:radial-gradient(ellipse_at_top_right,black_15%,transparent_72%)]"
        />
        <motion.div
          aria-hidden
          style={{ y: glowY }}
          className="pointer-events-none absolute -top-28 right-[-4%] size-[460px] rounded-full bg-accent-500/15 blur-[95px]"
        />
        <motion.div
          aria-hidden
          style={{ y: glowY }}
          className="pointer-events-none absolute -bottom-32 -left-16 size-[360px] rounded-full bg-status-purple-background blur-[90px] opacity-65"
        />

        <div className="relative z-10 grid items-center gap-8 sm:gap-12 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-2"
            >
              <Chip variant="caption" color="blue">
                Smart ATS Diagnostics
              </Chip>
              <Chip variant="caption" color="soft">
                Instant Word & PDF Builder
              </Chip>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.55, delay: 0.06, ease: EASE_OUT }}
              className="text-display-4-bold tracking-tight text-text-primary sm:text-display-2-bold lg:text-display-1-bold"
            >
              Turn every resume into an{" "}
              <span className="text-accent-500">interview magnet.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT }}
              className="max-w-xl text-headline-regular text-text-secondary"
            >
              Instantly see how hiring systems score your resume, pinpoint exact
              missing keywords, rewrite bullets for measurable impact, and export
              a clean, ATS-safe Word document in seconds.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.22, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link href="/analyze">
                <Button
                  variant="primary"
                  leadingIcon={RiRadarLine}
                  trailingIcon={RiArrowRightLine}
                >
                  Analyze My Resume
                </Button>
              </Link>
              <Link href="/builder">
                <Button variant="secondary" leadingIcon={RiFileEditLine}>
                  Build a Resume
                </Button>
              </Link>
            </motion.div>

            {/* Clean product metrics strip */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.3, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-6 border-t border-separator-border pt-5 text-caption-1-medium text-text-secondary"
            >
              <span className="inline-flex items-center gap-2">
                <RiCheckboxCircleLine
                  className="size-4 text-status-lime-text"
                  aria-hidden
                />
                12-point ATS checklist
              </span>
              <span className="inline-flex items-center gap-2">
                <RiShieldCheckLine
                  className="size-4 text-accent-500"
                  aria-hidden
                />
                Private in-memory scans
              </span>
              <span className="inline-flex items-center gap-2">
                <RiDownload2Line
                  className="size-4 text-status-purple-text"
                  aria-hidden
                />
                One-click .docx export
              </span>
            </motion.div>
          </div>

          {/* Right: Parallax Interactive Radar Card */}
          <motion.div
            style={{ y: radarY }}
            initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.65, delay: 0.16, ease: EASE_OUT }}
            className="flex min-w-0 justify-center lg:col-span-5 lg:justify-end"
          >
            <HeroRadar />
          </motion.div>
        </div>
      </section>

      {/* ── Smooth Role Marquee Strip ─────────────────────────────────── */}
      <Reveal y={10}>
        <div className="rr-marquee relative overflow-hidden rounded-2xl border border-separator-border bg-background-primary-default py-3.5 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="rr-marquee-track items-center gap-3">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((role, i) => (
              <Chip key={`${role}-${i}`} variant="caption" color="soft">
                {role}
              </Chip>
            ))}
          </div>
        </div>
      </Reveal>

      {/* ── Interactive Bento Feature Grid ────────────────────────────── */}
      <section className="flex flex-col gap-5">
        <Reveal>
          <div className="flex flex-col gap-1.5">
            <span className="text-caption-1-semibold uppercase tracking-wider text-accent-500">
              Everything you need to stand out
            </span>
            <h2 className="text-title-1-semibold tracking-tight text-text-primary">
              Designed for clarity, speed, and real hiring outcomes
            </h2>
          </div>
        </Reveal>

        <StaggerGroup className="grid gap-4 lg:grid-cols-12">
          {/* Card 1: Animated ATS Scanner */}
          <StaggerItem className="lg:col-span-7">
            <SpotlightCard className="h-full p-6 sm:p-7">
              <div className="grid h-full items-center gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <Chip variant="caption" color="cyan" className="self-start">
                    Deep ATS Match
                  </Chip>
                  <h3 className="text-title-2-semibold text-text-primary">
                    See exactly what recruiters and parsers catch first.
                  </h3>
                  <p className="text-body-regular text-text-secondary">
                    Get a transparent breakdown of skill overlap, experience
                    relevance, quantified impact, keywords, and formatting health.
                  </p>
                  <div className="pt-1">
                    <LinkButton href="/analyze" trailingIcon={RiArrowRightLine}>
                      Scan your resume
                    </LinkButton>
                  </div>
                </div>

                {/* Live animated scan beam card */}
                <div className="relative overflow-hidden rounded-2xl border border-separator-border bg-background-secondary-default p-4">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-linear-to-b from-accent-500/0 via-accent-500/20 to-accent-500/0 rr-scan-beam"
                  />
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-caption-1-semibold text-text-primary">
                        Senior_Engineer_Resume.pdf
                      </span>
                      <Chip variant="caption" color="lime">
                        92% Ready
                      </Chip>
                    </div>
                    <div className="flex flex-col gap-2">
                      <ProgressBar label="Skill Match" value={90} size="sm" />
                      <ProgressBar label="Keywords" value={84} size="sm" />
                      <ProgressBar label="Impact" value={94} size="sm" />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Chip variant="caption" color="lime">
                        React ✓
                      </Chip>
                      <Chip variant="caption" color="lime">
                        TypeScript ✓
                      </Chip>
                      <Chip variant="caption" color="lime">
                        AWS ✓
                      </Chip>
                      <Chip variant="caption" color="rose">
                        Kubernetes
                      </Chip>
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </StaggerItem>

          {/* Card 2: AI Bullet Rewriter */}
          <StaggerItem className="lg:col-span-5">
            <SpotlightCard className="flex h-full flex-col justify-between gap-4 p-6 sm:p-7">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <Chip variant="caption" color="purple">
                    Smart Rewriting
                  </Chip>
                  <RiSparklingLine
                    className="size-5 text-status-purple-text"
                    aria-hidden
                  />
                </div>
                <h3 className="text-title-3-semibold text-text-primary">
                  Upgrade vague bullets into measurable wins
                </h3>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="rounded-xl border border-separator-border bg-background-secondary-default/70 p-3.5">
                  <span className="text-caption-2-semibold uppercase text-text-tertiary">
                    Before
                  </span>
                  <p className="mt-0.5 text-caption-1-regular text-text-secondary">
                    Worked on backend APIs and improved system speed.
                  </p>
                </div>
                <div className="flex items-start justify-between gap-2 rounded-xl border border-accent-200 bg-accent-50 p-3.5 dark:border-accent-900 dark:bg-accent-950/40">
                  <div>
                    <span className="text-caption-2-semibold uppercase text-accent-600 dark:text-accent-400">
                      After
                    </span>
                    <p className="mt-0.5 text-caption-1-medium text-text-primary">
                      {SAMPLE_REWRITTEN_BULLET}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiFileCopyLine}
                    aria-label="Copy example bullet"
                    onClick={copyBullet}
                  />
                </div>
              </div>
            </SpotlightCard>
          </StaggerItem>

          {/* Card 3: Privacy First */}
          <StaggerItem className="lg:col-span-5">
            <SpotlightCard className="flex h-full flex-col gap-4 p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-status-lime-background text-status-lime-text">
                  <RiLock2Line className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-headline-semibold text-text-primary">
                    Private by Design
                  </h3>
                  <span className="text-caption-1-regular text-text-tertiary">
                    Your career history stays yours
                  </span>
                </div>
              </div>
              <p className="text-body-regular text-text-secondary">
                Resumes are parsed strictly in memory and never persisted to
                server storage. Save drafts and scan history privately inside
                your own browser.
              </p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                <Chip variant="caption" color="soft">
                  No file retention
                </Chip>
                <Chip variant="caption" color="soft">
                  Encrypted auth
                </Chip>
                <Chip variant="caption" color="soft">
                  Instant cleanup
                </Chip>
              </div>
            </SpotlightCard>
          </StaggerItem>

          {/* Card 4: Live Builder & Word Export */}
          <StaggerItem className="lg:col-span-7">
            <SpotlightCard className="h-full p-6 sm:p-7">
              <div className="grid h-full items-center gap-6 sm:grid-cols-12">
                <div className="flex flex-col gap-3 sm:col-span-7">
                  <Chip variant="caption" color="lime" className="self-start">
                    Resume Builder
                  </Chip>
                  <h3 className="text-title-3-semibold text-text-primary">
                    Clean single-column exports every ATS loves
                  </h3>
                  <p className="text-body-regular text-text-secondary">
                    Edit your summary, experience, projects, skills, and
                    education beside a live preview. Download a polished Word
                    document or save straight to PDF.
                  </p>
                  <div className="pt-1">
                    <LinkButton href="/builder" trailingIcon={RiArrowRightLine}>
                      Open builder
                    </LinkButton>
                  </div>
                </div>

                {/* Floating mini document preview */}
                <div className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-secondary-default p-4 sm:col-span-5 rr-float">
                  <div className="flex items-center justify-between border-b border-separator-border pb-2.5">
                    <div className="flex flex-col">
                      <span className="text-caption-1-semibold text-text-primary">
                        Alex Chen
                      </span>
                      <span className="text-caption-2-regular text-text-tertiary">
                        Product Engineer
                      </span>
                    </div>
                    <RiCheckboxCircleLine
                      className="size-4 text-status-lime-text"
                      aria-hidden
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 py-1">
                    <div className="h-2 w-1/2 rounded-full bg-accent-500/45" />
                    <div className="h-1.5 w-full rounded-full bg-separator-border" />
                    <div className="h-1.5 w-5/6 rounded-full bg-separator-border" />
                    <div className="mt-1.5 h-2 w-2/5 rounded-full bg-accent-500/45" />
                    <div className="h-1.5 w-full rounded-full bg-separator-border" />
                    <div className="h-1.5 w-4/6 rounded-full bg-separator-border" />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-caption-2-medium text-text-secondary">
                    <span>ATS Verified Layout</span>
                    <span className="text-status-lime-text">.docx · PDF</span>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </StaggerItem>
        </StaggerGroup>
      </section>

      {/* ── 3-Step Journey ────────────────────────────────────────────── */}
      <Reveal>
        <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card sm:p-10">
          <div className="mb-7 flex flex-col gap-1.5">
            <span className="text-caption-1-semibold uppercase tracking-wider text-accent-500">
              How It Works
            </span>
            <h2 className="text-title-2-semibold text-text-primary">
              From draft to interview-ready in three steps
            </h2>
          </div>

          <StaggerGroup className="grid gap-4 md:grid-cols-3" stagger={0.08}>
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.step}>
                  <div className="flex h-full flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/45 p-5 transition-colors hover:bg-background-secondary-default">
                    <div className="flex items-center justify-between">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-accent-100 text-accent-600 dark:bg-accent-950 dark:text-accent-300">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="font-mono text-caption-1-semibold text-text-tertiary">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-headline-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="text-body-regular text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </section>
      </Reveal>

      {/* ── Recent Activity (only when user has scans) ────────────────── */}
      {scans.length > 0 && (
        <Reveal>
          <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <RiHistoryLine
                  className="size-5 text-foreground-icon-secondary"
                  aria-hidden
                />
                <h2 className="text-title-3-semibold text-text-primary">
                  Your Recent Scans
                </h2>
              </div>
              <LinkButton
                href="/history"
                trailingIcon={RiArrowRightLine}
                size="small"
              >
                View all ({scans.length})
              </LinkButton>
            </div>
            <div className="flex flex-col divide-y divide-separator-border">
              {scans.slice(0, 4).map((scan) => (
                <Link
                  key={scan.id}
                  href="/analyze"
                  onClick={() => setActiveScanId(scan.id)}
                  className="flex flex-col gap-2 rounded-xl px-2 py-3.5 transition-colors hover:bg-background-primary-hover sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-body-medium text-text-primary">
                      {scan.targetRole || "Target Role"}
                    </span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {scan.sourceLabel} ·{" "}
                      {new Date(scan.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Chip
                      variant="caption"
                      color={
                        scan.result.resume_score >= 75
                          ? "lime"
                          : scan.result.resume_score >= 50
                            ? "yellow"
                            : "rose"
                      }
                    >
                      Score {scan.result.resume_score}
                    </Chip>
                    <Chip variant="caption" color="soft">
                      ATS {scan.result.ats_score}%
                    </Chip>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* ── Final Conversion Banner ───────────────────────────────────── */}
      <Reveal>
        <section className="relative overflow-hidden rounded-3xl border border-accent-200 bg-accent-50 p-8 sm:p-12 dark:border-accent-900 dark:bg-accent-950/40">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -bottom-16 size-72 rounded-full bg-accent-500/20 blur-[70px]"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex max-w-xl flex-col gap-2.5">
              <h2 className="text-title-1-semibold tracking-tight text-text-primary sm:text-display-4-semibold">
                Ready to land your next role?
              </h2>
              <p className="text-headline-regular text-text-secondary">
                Run a free resume check right now, uncover hidden keyword gaps,
                and export a job-ready resume in minutes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/analyze">
                <Button
                  variant="primary"
                  leadingIcon={RiRadarLine}
                  trailingIcon={RiArrowRightLine}
                >
                  Start Free Analysis
                </Button>
              </Link>
              <Link href="/builder">
                <Button variant="secondary" leadingIcon={RiFileEditLine}>
                  Create Resume
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </Reveal>
    </AppShell>
  );
}
