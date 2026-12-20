"use client";

import Link from "next/link";
import {
  RiAlertLine,
  RiArrowRightUpLine,
  RiBookOpenLine,
  RiBriefcaseLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCodeBoxLine,
  RiFileCopyLine,
  RiLightbulbLine,
  RiMoneyRupeeCircleLine,
  RiQuestionAnswerLine,
  RiSparklingLine,
} from "@remixicon/react";
import { Accordion, AccordionItem } from "@/components/base/accordion/accordion";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { LinkButton } from "@/components/base/buttons/link-button";
import { ProgressBar } from "@/components/base/progress/progress";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import { ScoreRing } from "@/components/resumeradar/score-ring";
import type { AnalyzeResponse } from "@/lib/types";
import { cx } from "@/utils/cx";

const BREAKDOWN_LABELS: {
  key: keyof AnalyzeResponse["score_breakdown"];
  label: string;
  weight: string;
}[] = [
  { key: "skill_match", label: "Skill Match", weight: "35%" },
  { key: "experience_relevance", label: "Experience Relevance", weight: "20%" },
  { key: "projects", label: "Projects", weight: "15%" },
  { key: "keyword_coverage", label: "Keyword Coverage", weight: "10%" },
  { key: "quantified_achievements", label: "Quantified Impact", weight: "10%" },
  { key: "structure", label: "ATS Structure", weight: "10%" },
];

export function AnalysisResults({
  result,
  sourceLabel,
  targetRole,
}: {
  result: AnalyzeResponse;
  sourceLabel?: string;
  targetRole?: string;
}) {
  const passedChecks = result.ats_checklist.filter((c) => c.status === "passed").length;
  const warningChecks = result.ats_checklist.filter((c) => c.status === "warning").length;
  const failedChecks = result.ats_checklist.filter((c) => c.status === "failed").length;

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Executive Score Header Card */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Chip
                variant="caption"
                color={result.ai_powered ? "purple" : "blue"}
              >
                {result.ai_powered ? "AI Enhanced" : "ATS Report"}
              </Chip>
              {targetRole && (
                <Chip variant="caption" color="neutral">
                  {targetRole}
                </Chip>
              )}
              {sourceLabel && (
                <Chip variant="caption" color="soft">
                  {sourceLabel}
                </Chip>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-title-2-semibold text-text-primary">
                {result.score_msg}
              </h2>
              <p className="text-body-regular text-text-secondary">
                Parsed {result.metadata.resume_characters.toLocaleString()} resume
                characters against {result.metadata.job_description_characters.toLocaleString()}{" "}
                JD characters in {result.metadata.processing_time_ms}ms.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Chip variant="bold" color="lime">
                {result.total_matched} Matched Skills
              </Chip>
              <Chip
                variant="bold"
                color={result.total_missing > 0 ? "rose" : "lime"}
              >
                {result.total_missing} Missing Skills
              </Chip>
              <Link href="/builder">
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiSparklingLine}
                >
                  Fix in Resume Builder
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-around gap-6 rounded-2xl bg-background-secondary-default p-5 lg:justify-end">
            <ScoreRing value={result.resume_score} label="Overall Score" />
            <ScoreRing value={result.skill_match_percent} label="Skill Match" />
            <ScoreRing value={result.ats_score} label="ATS Readiness" />
          </div>
        </div>
      </section>

      {/* Detailed Report Tabs */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6">
        <Tabs defaultSelectedKey="overview">
          <TabList aria-label="Analysis report sections">
            <Tab id="overview">Overview</Tab>
            <Tab id="ats" count={result.ats_checklist.length}>
              ATS Checklist
            </Tab>
            <Tab id="career" count={result.career_paths.length}>
              Career & Salary
            </Tab>
            <Tab id="growth" count={result.portfolio_recommendations.length + result.courses.length}>
              Projects & Courses
            </Tab>
            {result.interview_questions.length > 0 && (
              <Tab id="interview" count={result.interview_questions.length}>
                Interview Prep
              </Tab>
            )}
          </TabList>

          {/* OVERVIEW TAB */}
          <TabPanel id="overview" className="pt-2">
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Skills Comparison */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-headline-medium text-text-primary">
                      Matched Skills
                    </h3>
                    <Chip variant="caption" color="lime">
                      {result.matched_skills.length} found
                    </Chip>
                  </div>
                  {result.matched_skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.matched_skills.map((skill) => (
                        <Chip key={skill} variant="subtle" color="lime">
                          {skill}
                        </Chip>
                      ))}
                    </div>
                  ) : (
                    <p className="text-body-regular text-text-secondary">
                      No direct skill matches detected. Check your Skills section formatting.
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-headline-medium text-text-primary">
                      Missing Skills to Add
                    </h3>
                    <Chip
                      variant="caption"
                      color={result.missing_skills.length > 0 ? "rose" : "lime"}
                    >
                      {result.missing_skills.length} missing
                    </Chip>
                  </div>
                  {result.missing_skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {result.missing_skills.map((skill) => (
                        <Chip key={skill} variant="subtle" color="rose">
                          {skill}
                        </Chip>
                      ))}
                    </div>
                  ) : (
                    <p className="text-body-regular text-text-secondary">
                      Great coverage — every detected skill from the job description is present.
                    </p>
                  )}
                </div>

                {/* Actionable Tips */}
                <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4">
                  <div className="flex items-center gap-2">
                    <RiLightbulbLine className="size-5 text-accent-500" aria-hidden />
                    <h3 className="text-headline-medium text-text-primary">
                      Prioritized Recommendations
                    </h3>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {result.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl bg-background-primary-default p-3 text-body-regular text-text-primary border border-separator-border"
                      >
                        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-100 text-caption-2-semibold text-accent-700 dark:bg-accent-950 dark:text-accent-300">
                          {idx + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {result.rewrite_suggestions.length > 0 && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4">
                    <h3 className="text-headline-medium text-text-primary">
                      Bullet Rewrite Idea
                    </h3>
                    {result.rewrite_suggestions.map((s, i) => (
                      <div key={i} className="flex flex-col gap-2">
                        <div className="rounded-xl border border-separator-border bg-background-primary-default p-3">
                          <span className="text-caption-2-semibold uppercase text-text-tertiary">
                            Original
                          </span>
                          <p className="mt-1 text-body-regular text-text-secondary">
                            {s.original}
                          </p>
                        </div>
                        <div className="flex items-start justify-between gap-3 rounded-xl border border-accent-200 bg-accent-50 p-3 dark:border-accent-900 dark:bg-accent-950/40">
                          <div>
                            <span className="text-caption-2-semibold uppercase text-accent-600 dark:text-accent-400">
                              Stronger ATS Version
                            </span>
                            <p className="mt-1 text-body-medium text-text-primary">
                              {s.improved}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="small"
                            iconOnly
                            leadingIcon={RiFileCopyLine}
                            aria-label="Copy rewritten bullet"
                            onClick={() => copyText(s.improved, "Bullet")}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Score Breakdown */}
              <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-5 lg:col-span-5">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-headline-medium text-text-primary">
                    Explainable Score Breakdown
                  </h3>
                  <p className="text-caption-1-regular text-text-secondary">
                    Weighted formula used to calculate your overall resume score.
                  </p>
                </div>
                <div className="flex flex-col gap-4 pt-1">
                  {BREAKDOWN_LABELS.map((item) => (
                    <div key={item.key} className="flex flex-col gap-1">
                      <ProgressBar
                        label={
                          <span className="flex items-center gap-2 text-body-medium text-text-primary">
                            {item.label}
                            <span className="text-caption-2-medium text-text-tertiary">
                              ({item.weight})
                            </span>
                          </span>
                        }
                        value={result.score_breakdown[item.key]}
                        size="lg"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabPanel>

          {/* ATS CHECKLIST TAB */}
          <TabPanel id="ats" className="pt-2">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Chip variant="caption" color="lime">
                  {passedChecks} Passed
                </Chip>
                <Chip variant="caption" color="yellow">
                  {warningChecks} Warnings
                </Chip>
                <Chip variant="caption" color="rose">
                  {failedChecks} Failed
                </Chip>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {result.ats_checklist.map((item) => {
                  const Icon =
                    item.status === "passed"
                      ? RiCheckboxCircleLine
                      : item.status === "warning"
                        ? RiAlertLine
                        : RiCloseCircleLine;
                  const iconColor =
                    item.status === "passed"
                      ? "text-status-lime-text"
                      : item.status === "warning"
                        ? "text-status-yellow-text"
                        : "text-status-rose-text";
                  const chipColor =
                    item.status === "passed"
                      ? "lime"
                      : item.status === "warning"
                        ? "yellow"
                        : "rose";
                  return (
                    <div
                      key={item.label}
                      className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Icon className={cx("size-5 shrink-0", iconColor)} aria-hidden />
                          <span className="text-body-medium text-text-primary">
                            {item.label}
                          </span>
                        </div>
                        <Chip variant="caption" color={chipColor}>
                          {item.status}
                        </Chip>
                      </div>
                      <p className="text-body-regular text-text-secondary">
                        {item.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabPanel>

          {/* CAREER & SALARY TAB */}
          <TabPanel id="career" className="pt-2">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-5">
                <div className="flex items-center gap-2">
                  <RiBriefcaseLine className="size-5 text-accent-500" aria-hidden />
                  <h3 className="text-headline-medium text-text-primary">
                    Best-Fit Career Paths
                  </h3>
                </div>
                <div className="flex flex-col gap-4">
                  {result.career_paths.map((path) => (
                    <ProgressBar
                      key={path.role}
                      label={
                        <span className="text-body-medium text-text-primary">
                          {path.role}
                        </span>
                      }
                      value={path.match_pct}
                      size="md"
                    />
                  ))}
                  {result.career_paths.length === 0 && (
                    <p className="text-body-regular text-text-secondary">
                      Enable Career Paths in options to see role alignment.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RiMoneyRupeeCircleLine className="size-5 text-accent-500" aria-hidden />
                    <h3 className="text-headline-medium text-text-primary">
                      Estimated Market Range
                    </h3>
                  </div>
                  <Chip variant="caption" color="soft">
                    {result.salary_range.currency || "INR"}
                  </Chip>
                </div>

                {result.salary_range.median ? (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-separator-border bg-background-primary-default p-3">
                      <span className="text-caption-2-medium text-text-tertiary">
                        Entry / Min
                      </span>
                      <p className="mt-1 text-title-3-semibold tabular-nums text-text-primary">
                        {result.salary_range.min}
                      </p>
                    </div>
                    <div className="rounded-xl border border-accent-200 bg-accent-50 p-3 dark:border-accent-900 dark:bg-accent-950/40">
                      <span className="text-caption-2-medium text-accent-600 dark:text-accent-400">
                        Median
                      </span>
                      <p className="mt-1 text-title-3-semibold tabular-nums text-text-primary">
                        {result.salary_range.median}
                      </p>
                    </div>
                    <div className="rounded-xl border border-separator-border bg-background-primary-default p-3">
                      <span className="text-caption-2-medium text-text-tertiary">
                        Senior / Max
                      </span>
                      <p className="mt-1 text-title-3-semibold tabular-nums text-text-primary">
                        {result.salary_range.max}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-body-regular text-text-secondary">
                    Market salary benchmark is not available for this profile.
                  </p>
                )}

                {result.salary_range.why_range.length > 0 && (
                  <ul className="flex flex-col gap-1.5 text-body-regular text-text-secondary">
                    {result.salary_range.why_range.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-500" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {result.salary_range.disclaimer && (
                  <p className="text-caption-2-regular text-text-tertiary">
                    {result.salary_range.disclaimer}
                  </p>
                )}
              </div>
            </div>
          </TabPanel>

          {/* PROJECTS & COURSES TAB */}
          <TabPanel id="growth" className="pt-2">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="flex items-center gap-2">
                  <RiCodeBoxLine className="size-5 text-accent-500" aria-hidden />
                  <h3 className="text-headline-medium text-text-primary">
                    High-Signal Portfolio Projects
                  </h3>
                </div>
                {result.portfolio_recommendations.map((proj) => (
                  <div
                    key={proj.name}
                    className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-body-semibold text-text-primary">
                        {proj.name}
                      </h4>
                      <Chip variant="caption" color="purple">
                        {proj.difficulty}
                      </Chip>
                    </div>
                    <p className="text-body-regular text-text-secondary">
                      {proj.problem} {proj.features}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {proj.tech_stack.map((tech) => (
                        <Chip key={tech} variant="caption" color="neutral">
                          {tech}
                        </Chip>
                      ))}
                    </div>
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-separator-border bg-background-primary-default p-3">
                      <div className="min-w-0">
                        <span className="text-caption-2-semibold uppercase text-text-tertiary">
                          Sample Resume Bullet
                        </span>
                        <p className="mt-1 text-body-regular text-text-primary">
                          {proj.resume_bullet}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="small"
                        iconOnly
                        leadingIcon={RiFileCopyLine}
                        aria-label="Copy resume bullet"
                        onClick={() => copyText(proj.resume_bullet, "Project bullet")}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-4 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <RiBookOpenLine className="size-5 text-accent-500" aria-hidden />
                  <h3 className="text-headline-medium text-text-primary">
                    Recommended Courses
                  </h3>
                </div>
                {result.courses.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {result.courses.map((course) => (
                      <div
                        key={course.name}
                        className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-body-medium text-text-primary">
                            {course.name}
                          </span>
                          <Chip variant="caption" color="cyan">
                            {course.skill}
                          </Chip>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-caption-1-regular text-text-secondary">
                            {course.platform}
                          </span>
                          <LinkButton
                            href={course.url}
                            target="_blank"
                            rel="noreferrer"
                            size="small"
                            trailingIcon={RiArrowRightUpLine}
                          >
                            Open course
                          </LinkButton>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4 text-body-regular text-text-secondary">
                    No course recommendations needed for the current missing skill set.
                  </div>
                )}
              </div>
            </div>
          </TabPanel>

          {/* INTERVIEW PREP TAB */}
          {result.interview_questions.length > 0 && (
            <TabPanel id="interview" className="pt-2">
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <RiQuestionAnswerLine className="size-5 text-accent-500" aria-hidden />
                  <h3 className="text-headline-medium text-text-primary">
                    Role-Targeted Interview Questions
                  </h3>
                </div>
                <Accordion variant="separated">
                  {result.interview_questions.map((q, idx) => (
                    <AccordionItem
                      key={idx}
                      id={`q-${idx}`}
                      title={
                        <span className="flex flex-wrap items-center gap-2">
                          <Chip
                            variant="caption"
                            color={
                              q.difficulty === "Hard"
                                ? "rose"
                                : q.difficulty === "Medium"
                                  ? "yellow"
                                  : "lime"
                            }
                          >
                            {q.difficulty}
                          </Chip>
                          <Chip variant="caption" color="soft">
                            {q.category}
                          </Chip>
                          <span className="text-body-medium text-text-primary">
                            {q.question}
                          </span>
                        </span>
                      }
                    >
                      <p className="text-body-regular text-text-secondary">
                        <strong className="font-medium text-text-primary">Hint:</strong>{" "}
                        {q.hint}
                      </p>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </TabPanel>
          )}
        </Tabs>
      </section>
    </div>
  );
}
