"use client";

import { cx } from "@/utils/cx";

interface ScoreRingProps {
  value: number;
  label: string;
  size?: number;
  className?: string;
}

export function ScoreRing({
  value,
  label,
  size = 112,
  className,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const toneClass =
    clamped >= 75
      ? "stroke-status-lime-text"
      : clamped >= 50
        ? "stroke-status-yellow-text"
        : "stroke-status-rose-text";

  return (
    <div
      className={cx("relative inline-flex flex-col items-center gap-1.5", className)}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${label}: ${clamped} out of 100`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            className="stroke-background-tertiary-default"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cx(
              toneClass,
              "transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            )}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-title-1-semibold tabular-nums text-text-primary">
            {clamped}
          </span>
          <span className="text-caption-2-medium text-text-tertiary">/ 100</span>
        </div>
      </div>
      <span className="text-caption-1-medium text-text-secondary">{label}</span>
    </div>
  );
}
