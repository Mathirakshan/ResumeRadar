"use client";

import { useState } from "react";
import { Chip } from "@/components/base/badges/chip";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";

interface RadarProfile {
  id: string;
  label: string;
  role: string;
  score: number;
  ats: number;
  matched: number;
  missing: number;
  axes: { label: string; value: number; matched: boolean }[];
}

const RADAR_PROFILES: RadarProfile[] = [
  {
    id: "web",
    label: "Full Stack",
    role: "Senior Full Stack Engineer",
    score: 91,
    ats: 94,
    matched: 11,
    missing: 1,
    axes: [
      { label: "React", value: 0.94, matched: true },
      { label: "TS", value: 0.9, matched: true },
      { label: "FastAPI", value: 0.86, matched: true },
      { label: "Postgres", value: 0.82, matched: true },
      { label: "Docker", value: 0.78, matched: true },
      { label: "K8s", value: 0.44, matched: false },
    ],
  },
  {
    id: "aiml",
    label: "AI / ML",
    role: "AI / ML Research Engineer",
    score: 84,
    ats: 88,
    matched: 9,
    missing: 3,
    axes: [
      { label: "Python", value: 0.96, matched: true },
      { label: "PyTorch", value: 0.84, matched: true },
      { label: "LLMs", value: 0.88, matched: true },
      { label: "FastAPI", value: 0.8, matched: true },
      { label: "CUDA", value: 0.38, matched: false },
      { label: "Eval", value: 0.62, matched: false },
    ],
  },
  {
    id: "be",
    label: "Backend",
    role: "Principal Backend Engineer",
    score: 93,
    ats: 96,
    matched: 12,
    missing: 1,
    axes: [
      { label: "FastAPI", value: 0.95, matched: true },
      { label: "Postgres", value: 0.92, matched: true },
      { label: "Redis", value: 0.88, matched: true },
      { label: "Docker", value: 0.85, matched: true },
      { label: "AWS", value: 0.82, matched: true },
      { label: "Kafka", value: 0.52, matched: false },
    ],
  },
];

function polar(cxPt: number, cyPt: number, radius: number, index: number, total: number) {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return {
    x: cxPt + radius * Math.cos(angle),
    y: cyPt + radius * Math.sin(angle),
  };
}

export function HeroRadar() {
  const [selectedId, setSelectedId] = useState("web");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const profile =
    RADAR_PROFILES.find((p) => p.id === selectedId) ?? RADAR_PROFILES[0];

  const size = 280;
  const center = size / 2;
  const maxR = 92;
  const total = profile.axes.length;

  const polygonPoints = profile.axes
    .map((axis, i) => {
      const pt = polar(center, center, maxR * axis.value, i, total);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  const activeAxis = hoveredIdx !== null ? profile.axes[hoveredIdx] : null;

  return (
    <div className="relative flex w-full max-w-[420px] min-w-0 flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-lg sm:p-5">
      {/* Subtle top accent rule */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-accent-500 to-transparent opacity-70"
      />

      {/* Header + Score Chip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="text-caption-2-semibold uppercase tracking-wider text-text-tertiary">
            Skill Fit Preview
          </span>
          <span className="truncate text-body-semibold text-text-primary">
            {profile.role}
          </span>
        </div>
        <Chip variant="caption" color="lime">
          Match {profile.score}%
        </Chip>
      </div>

      <SegmentedControl
        selectedKeys={[selectedId]}
        onSelectionChange={(keys) => {
          const next = Array.from(keys)[0];
          if (typeof next === "string") setSelectedId(next);
        }}
        aria-label="Preview role vector"
        className="w-full"
      >
        {RADAR_PROFILES.map((p) => (
          <SegmentedControlItem key={p.id} id={p.id} className="flex-1 px-2 text-caption-1-medium sm:px-2.5 sm:text-body-medium">
            {p.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>

      {/* Responsive Radar SVG Canvas */}
      <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-separator-border bg-background-secondary-default/60 p-3">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-auto w-full max-w-[260px] overflow-visible"
          role="img"
          aria-label={`Skill vector radar for ${profile.role}`}
        >
          <defs>
            <radialGradient id="rr-radar-fill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--color-accent-500)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--color-accent-500)" stopOpacity="0.06" />
            </radialGradient>
            <linearGradient id="rr-sweep-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-accent-500)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--color-accent-500)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Concentric rings */}
          {[0.33, 0.66, 1].map((scale) => (
            <polygon
              key={scale}
              points={Array.from({ length: total }, (_, i) => {
                const pt = polar(center, center, maxR * scale, i, total);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(" ")}
              fill="none"
              stroke="var(--color-separator-border)"
              strokeWidth="1"
            />
          ))}

          {/* Rotating sweep wedge */}
          <g className="rr-radar-sweep" style={{ transformOrigin: `${center}px ${center}px` }}>
            <path
              d={`M ${center} ${center} L ${center} ${center - maxR} A ${maxR} ${maxR} 0 0 1 ${
                center + maxR * Math.sin(Math.PI / 3)
              } ${center - maxR * Math.cos(Math.PI / 3)} Z`}
              fill="url(#rr-sweep-grad)"
            />
          </g>

          {/* Axes lines */}
          {profile.axes.map((_, i) => {
            const outer = polar(center, center, maxR, i, total);
            return (
              <line
                key={i}
                x1={center}
                y1={center}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--color-separator-border)"
                strokeWidth="1"
              />
            );
          })}

          {/* Projected competency polygon */}
          <polygon
            points={polygonPoints}
            fill="url(#rr-radar-fill)"
            stroke="var(--color-accent-500)"
            strokeWidth="2"
            strokeLinejoin="round"
            className="transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />

          {/* Interactive nodes + labels */}
          {profile.axes.map((axis, i) => {
            const pt = polar(center, center, maxR * axis.value, i, total);
            const labelPt = polar(center, center, maxR + 24, i, total);
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={axis.label}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(isHovered ? null : i)}
              >
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11"
                    fill={
                      axis.matched
                        ? "var(--color-status-lime-background)"
                        : "var(--color-status-yellow-background)"
                    }
                    className="rr-pulse-ring"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4.5}
                  className={cx(
                    "transition-all duration-150",
                    axis.matched
                      ? "fill-status-lime-text stroke-background-primary-default"
                      : "fill-status-yellow-text stroke-background-primary-default"
                  )}
                  strokeWidth="2"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={cx(
                    "fill-text-secondary text-[11px] font-medium select-none",
                    isHovered && "fill-text-primary font-semibold"
                  )}
                >
                  {axis.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Clean non-overlapping status caption */}
        <div className="rounded-lg border border-separator-border bg-background-primary-default px-2.5 py-1 text-caption-2-medium text-text-secondary">
          {activeAxis
            ? `${activeAxis.label}: ${Math.round(activeAxis.value * 100)}% ${
                activeAxis.matched ? "matched" : "gap"
              }`
            : "Tap or hover any skill node"}
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col rounded-xl border border-separator-border bg-background-secondary-default/50 px-2.5 py-2 sm:px-3">
          <span className="text-caption-2-medium text-text-tertiary">ATS Ready</span>
          <span className="text-body-semibold tabular-nums text-text-primary sm:text-headline-semibold">
            {profile.ats}%
          </span>
        </div>
        <div className="flex flex-col rounded-xl border border-separator-border bg-background-secondary-default/50 px-2.5 py-2 sm:px-3">
          <span className="text-caption-2-medium text-text-tertiary">Matched</span>
          <span className="text-body-semibold tabular-nums text-status-lime-text sm:text-headline-semibold">
            {profile.matched} skills
          </span>
        </div>
        <div className="flex flex-col rounded-xl border border-separator-border bg-background-secondary-default/50 px-2.5 py-2 sm:px-3">
          <span className="text-caption-2-medium text-text-tertiary">Gaps</span>
          <span className="text-body-semibold tabular-nums text-status-yellow-text sm:text-headline-semibold">
            {profile.missing} found
          </span>
        </div>
      </div>
    </div>
  );
}
