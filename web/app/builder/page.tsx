"use client";

import { useEffect, useState } from "react";
import {
  RiAddLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiMagicLine,
  RiPrinterLine,
  RiRestartLine,
  RiSparklingLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Spinner } from "@/components/base/spinner/spinner";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import { AppShell } from "@/components/resumeradar/app-shell";
import { useApp } from "@/components/resumeradar/providers";
import {
  ApiError,
  enhanceSummary,
  exportResumeDocx,
  rewriteBullet,
} from "@/lib/api";
import { DEFAULT_BUILDER_DATA } from "@/lib/presets";
import { loadBuilderDraft, saveBuilderDraft } from "@/lib/storage";
import type { ResumeBuilderData } from "@/lib/types";

export default function BuilderPage() {
  const { health } = useApp();
  const [data, setData] = useState<ResumeBuilderData>(DEFAULT_BUILDER_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [newCert, setNewCert] = useState("");
  const [exporting, setExporting] = useState(false);
  const [enhancingSummary, setEnhancingSummary] = useState(false);
  const [rewritingKey, setRewritingKey] = useState<string | null>(null);

  useEffect(() => {
    setData(loadBuilderDraft(DEFAULT_BUILDER_DATA));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveBuilderDraft(data);
  }, [data, hydrated]);

  const handleExportDocx = async () => {
    if (!data.full_name.trim()) {
      toast.error("Full name is required before exporting.");
      return;
    }
    setExporting(true);
    try {
      const { blob, filename } = await exportResumeDocx(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("DOCX downloaded", { description: filename });
    } catch (err) {
      toast.error("Export failed", {
        description:
          err instanceof ApiError ? err.message : "Could not export DOCX file.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleEnhanceSummary = async () => {
    setEnhancingSummary(true);
    try {
      const res = await enhanceSummary({
        name: data.full_name,
        role: data.role,
        summary: data.summary,
        skills: data.skills,
        experience: data.experience.map((e) => ({
          title: e.title,
          company: e.company,
          desc: e.bullets.join(" ") || e.desc,
        })),
      });
      setData((prev) => ({ ...prev, summary: res.enhanced_summary }));
      toast.success("Summary enhanced with AI");
    } catch (err) {
      toast.error("AI rewrite unavailable", {
        description:
          err instanceof ApiError
            ? err.message
            : "AI writing assistance is currently unavailable.",
      });
    } finally {
      setEnhancingSummary(false);
    }
  };

  const handleRewriteBullet = async (expIdx: number, bulletIdx: number) => {
    const bullet = data.experience[expIdx]?.bullets[bulletIdx];
    if (!bullet?.trim()) return;
    const key = `${expIdx}-${bulletIdx}`;
    setRewritingKey(key);
    try {
      const res = await rewriteBullet({
        bullet,
        role: data.role,
        context: `${data.experience[expIdx].title} at ${data.experience[expIdx].company}`,
      });
      setData((prev) => {
        const exp = [...prev.experience];
        const bullets = [...exp[expIdx].bullets];
        bullets[bulletIdx] = res.improved;
        exp[expIdx] = { ...exp[expIdx], bullets };
        return { ...prev, experience: exp };
      });
      toast.success("Bullet rewritten with AI");
    } catch (err) {
      toast.error("AI rewrite unavailable", {
        description:
          err instanceof ApiError
            ? err.message
            : "AI writing assistance is currently unavailable.",
      });
    } finally {
      setRewritingKey(null);
    }
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!data.skills.includes(trimmed)) {
      setData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    }
    setNewSkill("");
  };

  const addCert = () => {
    const trimmed = newCert.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      certifications: [...prev.certifications, trimmed],
    }));
    setNewCert("");
  };

  return (
    <AppShell
      title="ATS Resume Builder"
      description="Craft a clean, single-column ATS-compatible resume with live preview, optional AI rewriting, and instant Word (.docx) export."
      actions={
        <>
          <Button
            variant="ghost"
            size="small"
            leadingIcon={RiRestartLine}
            onClick={() => {
              setData(DEFAULT_BUILDER_DATA);
              toast.success("Sample resume restored");
            }}
          >
            Reset
          </Button>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiPrinterLine}
            onClick={() => window.print()}
          >
            Print / PDF
          </Button>
          <Button
            variant="primary"
            size="small"
            leadingIcon={exporting ? undefined : RiDownload2Line}
            disabled={exporting}
            onClick={handleExportDocx}
          >
            {exporting ? (
              <span className="inline-flex items-center gap-2">
                <Spinner size="sm" />
                Exporting…
              </span>
            ) : (
              "Export DOCX"
            )}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Editor Pane */}
        <section className="min-w-0 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6 xl:col-span-6 print:hidden">
          <Tabs defaultSelectedKey="profile">
            <TabList aria-label="Resume builder sections">
              <Tab id="profile">Profile</Tab>
              <Tab id="experience" count={data.experience.length}>
                Experience
              </Tab>
              <Tab id="projects" count={data.projects.length}>
                Projects
              </Tab>
              <Tab id="skills" count={data.skills.length}>
                Skills & Edu
              </Tab>
            </TabList>

            {/* PROFILE */}
            <TabPanel id="profile" className="pt-2">
              <div className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    value={data.full_name}
                    onChange={(v) => setData((p) => ({ ...p, full_name: v }))}
                  />
                  <Input
                    label="Target Title"
                    value={data.role}
                    onChange={(v) => setData((p) => ({ ...p, role: v }))}
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={data.email}
                    onChange={(v) => setData((p) => ({ ...p, email: v }))}
                  />
                  <Input
                    label="Phone"
                    value={data.phone}
                    onChange={(v) => setData((p) => ({ ...p, phone: v }))}
                  />
                  <Input
                    label="Location"
                    value={data.location}
                    onChange={(v) => setData((p) => ({ ...p, location: v }))}
                  />
                  <Input
                    label="LinkedIn"
                    value={data.linkedin}
                    onChange={(v) => setData((p) => ({ ...p, linkedin: v }))}
                  />
                </div>
                <Input
                  label="GitHub / Portfolio"
                  value={data.github}
                  onChange={(v) => setData((p) => ({ ...p, github: v }))}
                />

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-medium text-text-primary">
                      Professional Summary
                    </span>
                    <Button
                      variant="secondary"
                      size="xs"
                      leadingIcon={enhancingSummary ? undefined : RiSparklingLine}
                      disabled={enhancingSummary}
                      onClick={handleEnhanceSummary}
                    >
                      {enhancingSummary ? "Enhancing…" : "AI Enhance"}
                    </Button>
                  </div>
                  <Textarea
                    aria-label="Professional Summary"
                    value={data.summary}
                    onChange={(v) => setData((p) => ({ ...p, summary: v }))}
                    rows={5}
                  />
                  {health && !health.ai_configured && (
                    <span className="text-caption-2-regular text-text-tertiary">
                      AI rewriting is optional and activates automatically when enabled on your workspace.
                    </span>
                  )}
                </div>
              </div>
            </TabPanel>

            {/* EXPERIENCE */}
            <TabPanel id="experience" className="pt-2">
              <div className="flex flex-col gap-4">
                {data.experience.map((exp, expIdx) => (
                  <div
                    key={expIdx}
                    className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-caption-1-semibold uppercase text-text-tertiary">
                        Role {expIdx + 1}
                      </span>
                      <Button
                        variant="ghost"
                        size="xs"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Remove role ${expIdx + 1}`}
                        onClick={() =>
                          setData((prev) => ({
                            ...prev,
                            experience: prev.experience.filter(
                              (_, idx) => idx !== expIdx
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="Job Title"
                        size="small"
                        value={exp.title}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.experience];
                            next[expIdx] = { ...next[expIdx], title: v };
                            return { ...prev, experience: next };
                          })
                        }
                      />
                      <Input
                        label="Company"
                        size="small"
                        value={exp.company}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.experience];
                            next[expIdx] = { ...next[expIdx], company: v };
                            return { ...prev, experience: next };
                          })
                        }
                      />
                    </div>
                    <Input
                      label="Dates & Location"
                      size="small"
                      value={exp.dates}
                      onChange={(v) =>
                        setData((prev) => {
                          const next = [...prev.experience];
                          next[expIdx] = { ...next[expIdx], dates: v };
                          return { ...prev, experience: next };
                        })
                      }
                    />
                    <div className="flex flex-col gap-2">
                      <span className="text-caption-1-medium text-text-secondary">
                        Impact Bullets
                      </span>
                      {exp.bullets.map((bullet, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <Textarea
                              aria-label={`Bullet ${bIdx + 1}`}
                              size="small"
                              rows={2}
                              value={bullet}
                              onChange={(v) =>
                                setData((prev) => {
                                  const next = [...prev.experience];
                                  const bullets = [...next[expIdx].bullets];
                                  bullets[bIdx] = v;
                                  next[expIdx] = { ...next[expIdx], bullets };
                                  return { ...prev, experience: next };
                                })
                              }
                            />
                          </div>
                          <div className="flex flex-col gap-1 pt-0.5">
                            <Button
                              variant="secondary"
                              size="xs"
                              iconOnly
                              leadingIcon={RiMagicLine}
                              aria-label="Rewrite bullet with AI"
                              disabled={rewritingKey === `${expIdx}-${bIdx}`}
                              onClick={() => handleRewriteBullet(expIdx, bIdx)}
                            />
                            <Button
                              variant="ghost"
                              size="xs"
                              iconOnly
                              leadingIcon={RiDeleteBinLine}
                              aria-label="Remove bullet"
                              onClick={() =>
                                setData((prev) => {
                                  const next = [...prev.experience];
                                  next[expIdx] = {
                                    ...next[expIdx],
                                    bullets: next[expIdx].bullets.filter(
                                      (_, i) => i !== bIdx
                                    ),
                                  };
                                  return { ...prev, experience: next };
                                })
                              }
                            />
                          </div>
                        </div>
                      ))}
                      <Button
                        variant="ghost"
                        size="xs"
                        leadingIcon={RiAddLine}
                        className="self-start"
                        onClick={() =>
                          setData((prev) => {
                            const next = [...prev.experience];
                            next[expIdx] = {
                              ...next[expIdx],
                              bullets: [
                                ...next[expIdx].bullets,
                                "Delivered measurable outcome using key technologies.",
                              ],
                            };
                            return { ...prev, experience: next };
                          })
                        }
                      >
                        Add bullet
                      </Button>
                    </div>
                  </div>
                ))}

                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiAddLine}
                  onClick={() =>
                    setData((prev) => ({
                      ...prev,
                      experience: [
                        ...prev.experience,
                        {
                          title: "Software Engineer",
                          company: "Company Name",
                          dates: "2023 – Present",
                          desc: "",
                          bullets: ["Built a feature that improved performance by [X%]."],
                        },
                      ],
                    }))
                  }
                >
                  Add Experience
                </Button>
              </div>
            </TabPanel>

            {/* PROJECTS */}
            <TabPanel id="projects" className="pt-2">
              <div className="flex flex-col gap-4">
                {data.projects.map((proj, pIdx) => (
                  <div
                    key={pIdx}
                    className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-caption-1-semibold uppercase text-text-tertiary">
                        Project {pIdx + 1}
                      </span>
                      <Button
                        variant="ghost"
                        size="xs"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Remove project ${pIdx + 1}`}
                        onClick={() =>
                          setData((prev) => ({
                            ...prev,
                            projects: prev.projects.filter((_, i) => i !== pIdx),
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="Project Name"
                        size="small"
                        value={proj.name}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.projects];
                            next[pIdx] = { ...next[pIdx], name: v };
                            return { ...prev, projects: next };
                          })
                        }
                      />
                      <Input
                        label="Tech Stack"
                        size="small"
                        value={proj.tech_stack}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.projects];
                            next[pIdx] = { ...next[pIdx], tech_stack: v };
                            return { ...prev, projects: next };
                          })
                        }
                      />
                    </div>
                    <Input
                      label="Link (optional)"
                      size="small"
                      value={proj.link}
                      onChange={(v) =>
                        setData((prev) => {
                          const next = [...prev.projects];
                          next[pIdx] = { ...next[pIdx], link: v };
                          return { ...prev, projects: next };
                        })
                      }
                    />
                    <Textarea
                      label="Summary & Impact"
                      size="small"
                      rows={2}
                      value={proj.desc}
                      onChange={(v) =>
                        setData((prev) => {
                          const next = [...prev.projects];
                          next[pIdx] = { ...next[pIdx], desc: v };
                          return { ...prev, projects: next };
                        })
                      }
                    />
                  </div>
                ))}
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiAddLine}
                  onClick={() =>
                    setData((prev) => ({
                      ...prev,
                      projects: [
                        ...prev.projects,
                        {
                          name: "New Project",
                          tech_stack: "React, FastAPI, PostgreSQL",
                          link: "",
                          desc: "Describe what you built and the measurable impact.",
                        },
                      ],
                    }))
                  }
                >
                  Add Project
                </Button>
              </div>
            </TabPanel>

            {/* SKILLS & EDUCATION */}
            <TabPanel id="skills" className="pt-2">
              <div className="flex flex-col gap-6">
                {/* Skills */}
                <div className="flex flex-col gap-3">
                  <span className="text-body-medium text-text-primary">
                    Skills
                  </span>
                  <div className="flex gap-2">
                    <div className="min-w-0 flex-1">
                      <Input
                        aria-label="Add skill"
                        placeholder="Add a skill (e.g. Kubernetes)"
                        value={newSkill}
                        onChange={setNewSkill}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      leadingIcon={RiAddLine}
                      onClick={addSkill}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {data.skills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() =>
                          setData((prev) => ({
                            ...prev,
                            skills: prev.skills.filter((s) => s !== skill),
                          }))
                        }
                        title="Click to remove"
                        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <Chip variant="caption" color="blue" className="cursor-pointer hover:opacity-80">
                          {skill} ×
                        </Chip>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Education */}
                <div className="flex flex-col gap-3">
                  <span className="text-body-medium text-text-primary">
                    Education
                  </span>
                  {data.education.map((ed, idx) => (
                    <div
                      key={idx}
                      className="grid gap-3 rounded-2xl border border-separator-border bg-background-secondary-default/40 p-4 sm:grid-cols-2"
                    >
                      <Input
                        label="Degree"
                        size="small"
                        value={ed.degree}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.education];
                            next[idx] = { ...next[idx], degree: v };
                            return { ...prev, education: next };
                          })
                        }
                      />
                      <Input
                        label="Institution"
                        size="small"
                        value={ed.institution}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.education];
                            next[idx] = { ...next[idx], institution: v };
                            return { ...prev, education: next };
                          })
                        }
                      />
                      <Input
                        label="Year"
                        size="small"
                        value={ed.year}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.education];
                            next[idx] = { ...next[idx], year: v };
                            return { ...prev, education: next };
                          })
                        }
                      />
                      <Input
                        label="Details / GPA"
                        size="small"
                        value={ed.details}
                        onChange={(v) =>
                          setData((prev) => {
                            const next = [...prev.education];
                            next[idx] = { ...next[idx], details: v };
                            return { ...prev, education: next };
                          })
                        }
                      />
                    </div>
                  ))}
                </div>

                {/* Certifications */}
                <div className="flex flex-col gap-3">
                  <span className="text-body-medium text-text-primary">
                    Certifications
                  </span>
                  <div className="flex gap-2">
                    <div className="min-w-0 flex-1">
                      <Input
                        aria-label="Add certification"
                        placeholder="Add certification name"
                        value={newCert}
                        onChange={setNewCert}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCert();
                          }
                        }}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      leadingIcon={RiAddLine}
                      onClick={addCert}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {data.certifications.map((cert, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default/40 px-3 py-2"
                      >
                        <span className="text-body-regular text-text-primary">
                          {cert}
                        </span>
                        <Button
                          variant="ghost"
                          size="xs"
                          iconOnly
                          leadingIcon={RiDeleteBinLine}
                          aria-label="Remove certification"
                          onClick={() =>
                            setData((prev) => ({
                              ...prev,
                              certifications: prev.certifications.filter(
                                (_, idx) => idx !== i
                              ),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabPanel>
          </Tabs>
        </section>

        {/* Live ATS Resume Preview */}
        <section className="min-w-0 overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-8 xl:col-span-6 print:border-0 print:shadow-none print:p-0">
          <div className="mb-4 flex items-center justify-between border-b border-separator-border pb-3 print:hidden">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
              Live Single-Column ATS Preview
            </span>
            <Chip variant="caption" color="lime">
              ATS Safe Format
            </Chip>
          </div>

          <article className="flex flex-col gap-5 text-text-primary">
            <header className="flex flex-col items-center gap-1 border-b border-separator-border pb-4 text-center">
              <h2 className="text-title-1-bold tracking-tight text-text-primary">
                {data.full_name || "Your Name"}
              </h2>
              {data.role && (
                <p className="text-headline-medium text-text-secondary">
                  {data.role}
                </p>
              )}
              <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-caption-1-regular text-text-tertiary">
                {[data.email, data.phone, data.location, data.linkedin, data.github]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </header>

            {data.summary && (
              <div className="flex flex-col gap-1.5">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Professional Summary
                </h3>
                <p className="text-body-regular text-text-secondary leading-relaxed">
                  {data.summary}
                </p>
              </div>
            )}

            {data.skills.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Skills
                </h3>
                <p className="text-body-regular text-text-secondary">
                  {data.skills.join(", ")}
                </p>
              </div>
            )}

            {data.experience.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Experience
                </h3>
                {data.experience.map((exp, idx) => (
                  <div key={idx} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-body-semibold text-text-primary">
                        {exp.title}
                        {exp.company ? ` — ${exp.company}` : ""}
                      </span>
                      <span className="text-caption-1-regular text-text-tertiary">
                        {exp.dates}
                      </span>
                    </div>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-body-regular text-text-secondary">
                      {exp.bullets.filter(Boolean).map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {data.projects.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Projects
                </h3>
                {data.projects.map((proj, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-body-semibold text-text-primary">
                        {proj.name}
                        {proj.tech_stack && (
                          <span className="font-normal text-text-tertiary">
                            {" "}
                            · {proj.tech_stack}
                          </span>
                        )}
                      </span>
                      {proj.link && (
                        <span className="text-caption-1-regular text-accent-600 dark:text-accent-400">
                          {proj.link}
                        </span>
                      )}
                    </div>
                    {proj.desc && (
                      <p className="text-body-regular text-text-secondary">
                        {proj.desc}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {data.education.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Education
                </h3>
                {data.education.map((ed, idx) => (
                  <div key={idx} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-body-medium text-text-primary">
                      {ed.degree} — {ed.institution}
                    </span>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {[ed.year, ed.details].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {data.certifications.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <h3 className="border-b border-separator-border pb-1 text-caption-1-semibold uppercase tracking-wider text-text-primary">
                  Certifications
                </h3>
                <ul className="list-disc pl-5 text-body-regular text-text-secondary">
                  {data.certifications.map((cert, i) => (
                    <li key={i}>{cert}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        </section>
      </div>
    </AppShell>
  );
}
