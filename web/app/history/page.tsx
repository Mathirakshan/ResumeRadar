"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  RiArrowRightLine,
  RiDeleteBinLine,
  RiRadarLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { SearchField } from "@/components/base/search-field/search-field";
import { toast } from "@/components/base/toast/toast";
import { AppShell } from "@/components/resumeradar/app-shell";
import {
  clearScans,
  deleteScan,
  loadScans,
  setActiveScanId,
} from "@/lib/storage";
import type { StoredScan } from "@/lib/types";

export default function HistoryPage() {
  const [scans, setScans] = useState<StoredScan[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setScans(loadScans());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scans;
    return scans.filter(
      (s) =>
        s.targetRole.toLowerCase().includes(q) ||
        s.sourceLabel.toLowerCase().includes(q) ||
        s.result.matched_skills.some((sk) => sk.toLowerCase().includes(q))
    );
  }, [scans, query]);

  return (
    <AppShell
      title="Scan History"
      description="All resume analyses stored locally in your browser. Reopen any report or compare target roles."
      actions={
        scans.length > 0 && (
          <Button
            variant="danger"
            size="small"
            leadingIcon={RiDeleteBinLine}
            onClick={() => {
              clearScans();
              setScans([]);
              toast.success("History cleared");
            }}
          >
            Clear All
          </Button>
        )
      }
    >
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-sm">
            <SearchField
              aria-label="Search scans"
              placeholder="Filter by role, file name, or skill…"
              value={query}
              onChange={setQuery}
            />
          </div>
          <Link href="/analyze">
            <Button variant="primary" size="small" leadingIcon={RiRadarLine}>
              New Analysis
            </Button>
          </Link>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default/40 p-8 text-center">
            <p className="text-body-medium text-text-primary">
              {scans.length === 0
                ? "No analyses recorded yet."
                : "No scans match your search filter."}
            </p>
            <p className="mt-1 text-body-regular text-text-secondary">
              Run an analysis in the Analyze Match workspace to save reports here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-separator-border">
            {filtered.map((scan) => (
              <div
                key={scan.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-body-semibold text-text-primary">
                      {scan.targetRole}
                    </span>
                    <Chip variant="caption" color="soft">
                      {scan.sourceLabel}
                    </Chip>
                  </div>
                  <span className="text-caption-1-regular text-text-tertiary">
                    {new Date(scan.createdAt).toLocaleString()} ·{" "}
                    {scan.result.total_matched} matched,{" "}
                    {scan.result.total_missing} missing
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                  <Chip variant="caption" color="blue">
                    ATS {scan.result.ats_score}%
                  </Chip>
                  <Link
                    href="/analyze"
                    onClick={() => setActiveScanId(scan.id)}
                  >
                    <Button
                      variant="secondary"
                      size="xs"
                      trailingIcon={RiArrowRightLine}
                    >
                      Open
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="xs"
                    iconOnly
                    leadingIcon={RiDeleteBinLine}
                    aria-label="Delete scan"
                    onClick={() => {
                      const next = deleteScan(scan.id);
                      setScans(next);
                      toast.success("Scan removed");
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
