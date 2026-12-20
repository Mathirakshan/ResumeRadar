"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RiArrowDownLine,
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

  const resultsRef = useRef<HTMLDivElement>(null);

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

  const scrollToResults = useCallback(() => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    });
  }, []);

  const runAnalysis = useCallback(
    async (overrideFile?: File) => {
      setErrorMsg(null);
      const activeFile = overrideFile ?? file;

      if (!jobDescription.trim()) {
        setErrorMsg("Please paste a job description to compare against.");
        toast.error("Job description required");
        return;
      }
      if (!overrideFile && mode === "file" && !activeFile) {
        setErrorMsg("Please upload a .pdf or .docx resume file first.");
        toast.error("No resume uploaded");
        return;
      }
      if (!overrideFile && mode === "text" && resumeText.trim().length < 20) {
        setErrorMsg("Please paste your resume text (or load the sample resume).");
        toast.error("Resume text required");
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
        const useFile = Boolean(overrideFile) || (mode === "file" && activeFile);
        const sourceLabel =
          useFile && activeFile ? activeFile.name : "Pasted resume text";
        const data =
          useFile && activeFile
            ? await analyzeFile(activeFile, jobDescription, opts)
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
        toast.success("Analysis ready", {
          description: `Score ${data.resume_score}/100 · ATS ${data.ats_score}%`,
        });
        scrollToResults();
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
    },
    [
      file,
      mode,
      resumeText,
      jobDescription,
      targetRole,
      includeAts,
      includeCourses,
      includeCareerPaths,
      includeRewriter,
      includeInterview,
      scrollToResults,
    ]
  );

  const handleFileSelected = useCallback(
    (selected: File) => {
      setFile(selected);
      setErrorMsg(null);
      if (jobDescription.trim()) {
        void runAnalysis(selected);
      }
    },
    [jobDescription, runAnalysis]
  );

  const applyPreset = (presetId: string) => {
    const preset = ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTargetRole(preset.title);
    setJobDescription(preset.description);
  };

  return (
    <AppShell
      title="Analyze & Match Workspace"
      description="Upload a PDF or Word resume — or paste plain text — to get an instant ATS match report and actionable recommendations."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {result && (
            <>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiArrowDownLine}
                onClick={scrollToResults}
              >
                Jump to Results
              </Button>
              <Button
                variant="ghost"
                size="small"
                leadingIcon={RiDeleteBinLine}
                onClick={() => {
                  setResult(null);
                  setFile(null);
                  setErrorMsg(null);
                }}
              >
                New Scan
              </Button>
            </>
          )}
        </div>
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
                onFileSelect={handleFileSelected}
              />
              {file && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2.5">
                  <span className="inline-flex min-w-0 flex-1 items-center gap-2 text-body-medium text-text-primary">
                    <RiFileTextLine className="size-4 shrink-0 text-accent-500" aria-hidden />
                    <span className="truncate">{file.name}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="xs"
                      disabled={loading}
                      onClick={() => void runAnalysis(file)}
                    >
                      {loading ? "Analyzing…" : "Re-analyze"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => setFile(null)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              )}
              <p className="text-caption-1-regular text-text-tertiary">
                Uploading a .pdf or .docx automatically analyzes your resume
                against the selected job description.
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

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-border-error-default bg-status-rose-background px-4 py-3 text-body-medium text-status-rose-text"
            >
              {errorMsg}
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

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-separator-border pt-5">
          <span className="inline-flex items-center gap-2 text-caption-1-regular text-text-secondary">
            <RiUploadCloud2Line className="size-4 text-foreground-icon-tertiary" aria-hidden />
            Processed privately in memory — files are never stored
          </span>
          <Button
            variant="primary"
            leadingIcon={loading ? undefined : RiRadarLine}
            disabled={loading}
            onClick={() => void runAnalysis()}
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

      {/* Live Loading State */}
      {loading && (
        <section className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-10 text-center shadow-card">
          <Spinner size="lg" />
          <p className="text-headline-medium text-text-primary">
            Analyzing your resume…
          </p>
          <p className="text-body-regular text-text-secondary">
            Parsing sections, matching skills, and running the 12-point ATS checklist.
          </p>
        </section>
      )}

      {/* Results Anchor */}
      <div ref={resultsRef} id="results" className="scroll-mt-28">
        {result && !loading && (
          <AnalysisResults
            result={result}
            sourceLabel={resultSource}
            targetRole={resultRole}
          />
        )}
      </div>
    </AppShell>
  );
}
