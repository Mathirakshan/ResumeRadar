"use client";

import { useEffect, useState } from "react";
import {
  RiDeleteBinLine,
  RiFileTextLine,
  RiRadarLine,
  RiSparklingLine,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Spinner } from "@/components/base/spinner/spinner";
import { SwitchCard } from "@/components/base/switch/switch-card";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import { AnalysisResults } from "@/components/resumeradar/analysis-results";
import { AppShell } from "@/components/resumeradar/app-shell";
import { analyzeFile, analyzeText, ApiError } from "@/lib/api";
import { ROLE_PRESETS, SAMPLE_RESUME_TEXT } from "@/lib/presets";
import { getActiveScanId, loadScans, saveScan } from "@/lib/storage";
import type { AnalyzeResponse } from "@/lib/types";

export default function AnalyzePage() {
  const [mode, setMode] = useState<"file" | "text">("file");
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [jobDescription, setJobDescription] = useState(
    ROLE_PRESETS[0].description
  );

  const [includeAts, setIncludeAts] = useState(true);
  const [includeCourses, setIncludeCourses] = useState(true);
  const [includeCareerPaths, setIncludeCareerPaths] = useState(true);
  const [includeRewriter, setIncludeRewriter] = useState(true);
  const [includeInterview, setIncludeInterview] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [resultSource, setResultSource] = useState<string>("");
  const [resultRole, setResultRole] = useState<string>("");

  useEffect(() => {
    const activeId = getActiveScanId();
    if (!activeId) return;
    const saved = loadScans().find((s) => s.id === activeId);
    if (saved) {
      setResult(saved.result);
      setResultSource(saved.sourceLabel);
      setResultRole(saved.targetRole);
    }
  }, []);

  const applyPreset = (presetId: string) => {
    const preset = ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTargetRole(preset.title);
    setJobDescription(preset.description);
  };

  const handleAnalyze = async () => {
    setErrorMsg(null);
    if (!jobDescription.trim()) {
      setErrorMsg("Please paste a job description to compare against.");
      return;
    }
    if (mode === "file" && !file) {
      setErrorMsg("Please upload a .pdf or .docx resume file first.");
      return;
    }
    if (mode === "text" && resumeText.trim().length < 20) {
      setErrorMsg("Please paste your resume text (or load the sample resume).");
      return;
    }

    const opts = {
      include_ats: includeAts,
      include_courses: includeCourses,
      include_career_paths: includeCareerPaths,
      include_rewriter: includeRewriter,
      include_interview_questions: includeInterview,
    };

    setLoading(true);
    try {
      const sourceLabel =
        mode === "file" && file ? file.name : "Pasted resume text";
      const data =
        mode === "file" && file
          ? await analyzeFile(file, jobDescription, opts)
          : await analyzeText(resumeText, jobDescription, opts);

      setResult(data);
      setResultSource(sourceLabel);
      setResultRole(targetRole.trim() || "Target Role");
      saveScan({
        id: `scan_${Date.now()}`,
        createdAt: new Date().toISOString(),
        targetRole: targetRole.trim() || "Target Role",
        sourceLabel,
        result: data,
      });
      toast.success("Analysis complete", {
        description: `Score ${data.resume_score}/100 · ATS ${data.ats_score}%`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Something went wrong while analyzing your resume.";
      setErrorMsg(message);
      toast.error("Analysis failed", { description: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Analyze & Match Workspace"
      description="Upload a PDF or Word resume — or paste plain text — to get an instant ATS match report and actionable recommendations."
      actions={
        result && (
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiDeleteBinLine}
            onClick={() => {
              setResult(null);
              setErrorMsg(null);
            }}
          >
            New Scan
          </Button>
        )
      }
    >
      {/* Input Workspace */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Left: Resume Source */}
        <div className="flex min-w-0 flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-title-3-semibold text-text-primary">
              1. Resume Source
            </h2>
            <SegmentedControl
              selectedKeys={[mode]}
              onSelectionChange={(keys) => {
                const next = Array.from(keys)[0];
                if (next === "file" || next === "text") setMode(next);
              }}
              aria-label="Resume input mode"
            >
              <SegmentedControlItem id="file">Upload File</SegmentedControlItem>
              <SegmentedControlItem id="text">Paste Text</SegmentedControlItem>
            </SegmentedControl>
          </div>

          {mode === "file" ? (
            <div className="flex flex-col gap-3">
              <FileUpload
                allowedExtensions={["pdf", "docx"]}
                maxBytes={5 * 1024 * 1024}
                onUploadComplete={(uploaded) => {
                  setFile(uploaded);
                  setErrorMsg(null);
                  toast.success("Resume ready", { description: uploaded.name });
                }}
              />
              {file && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2">
                  <span className="inline-flex min-w-0 items-center gap-2 text-body-medium text-text-primary">
                    <RiFileTextLine className="size-4 shrink-0 text-accent-500" aria-hidden />
                    <span className="truncate">{file.name}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setFile(null)}
                  >
                    Remove
                  </Button>
                </div>
              )}
              <p className="text-caption-1-regular text-text-tertiary">
                Supports text-based .pdf and .docx up to 5 MB. Files stay in
                memory only and are never saved to disk.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-caption-1-medium text-text-secondary">
                  Plain text resume content
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  leadingIcon={RiSparklingLine}
                  onClick={() => {
                    setResumeText(SAMPLE_RESUME_TEXT);
                    setErrorMsg(null);
                  }}
                >
                  Load sample resume
                </Button>
              </div>
              <Textarea
                aria-label="Resume text"
                placeholder="Paste your full resume text here (include Summary, Experience, Projects, Skills, Education)…"
                value={resumeText}
                onChange={setResumeText}
                rows={11}
                showCount
                maxLength={50000}
              />
            </div>
          )}
        </div>

        {/* Right: Target Role & JD */}
        <div className="flex min-w-0 flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <h2 className="text-title-3-semibold text-text-primary">
              2. Target Job Description
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  <Chip
                    variant="caption"
                    color={targetRole === preset.title ? "blue" : "soft"}
                    className="cursor-pointer hover:brightness-95"
                  >
                    {preset.title}
                  </Chip>
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Target Role Label"
            placeholder="e.g. Senior Full Stack Engineer"
            value={targetRole}
            onChange={setTargetRole}
          />

          <Textarea
            label="Job Description"
            placeholder="Paste the job posting requirements, responsibilities, and tech stack…"
            value={jobDescription}
            onChange={setJobDescription}
            rows={8}
            showCount
            maxLength={30000}
          />
        </div>
      </section>

      {/* Module Options + Submit */}
      <section className="min-w-0 overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card sm:p-6">
        <div className="mb-4 flex flex-col gap-1">
          <h2 className="text-title-3-semibold text-text-primary">
            3. Diagnostic Modules
          </h2>
          <p className="text-body-regular text-text-secondary">
            Choose which sections to include in your report.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SwitchCard
            title="ATS Checklist"
            description="12 readability & keyword checks"
            isSelected={includeAts}
            onChange={setIncludeAts}
            size="sm"
          />
          <SwitchCard
            title="Career Paths"
            description="Role alignment scoring"
            isSelected={includeCareerPaths}
            onChange={setIncludeCareerPaths}
            size="sm"
          />
          <SwitchCard
            title="Course Suggestions"
            description="Targeted learning for gaps"
            isSelected={includeCourses}
            onChange={setIncludeCourses}
            size="sm"
          />
          <SwitchCard
            title="Bullet Rewriter"
            description="ATS-focused phrasing idea"
            isSelected={includeRewriter}
            onChange={setIncludeRewriter}
            size="sm"
          />
          <SwitchCard
            title="Interview Questions"
            description="Role questions with hints"
            isSelected={includeInterview}
            onChange={setIncludeInterview}
            size="sm"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-border-error-default bg-status-rose-background px-4 py-3 text-body-medium text-status-rose-text"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-separator-border pt-5">
          <span className="inline-flex items-center gap-2 text-caption-1-regular text-text-secondary">
            <RiUploadCloud2Line className="size-4 text-foreground-icon-tertiary" aria-hidden />
            Processed privately in memory — files are never stored
          </span>
          <Button
            variant="primary"
            leadingIcon={loading ? undefined : RiRadarLine}
            disabled={loading}
            onClick={handleAnalyze}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Spinner size="sm" />
                Analyzing Resume…
              </span>
            ) : (
              "Run Full Analysis"
            )}
          </Button>
        </div>
      </section>

      {/* Results */}
      {result && (
        <AnalysisResults
          result={result}
          sourceLabel={resultSource}
          targetRole={resultRole}
        />
      )}
    </AppShell>
  );
}
