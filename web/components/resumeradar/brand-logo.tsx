import { cx } from "@/utils/cx";

export function BrandLogo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent-600 text-text-white shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" opacity="0.4" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.75" opacity="0.7" />
          <path d="M12 12L18.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.75" fill="currentColor" />
        </svg>
      </span>
      {showText && (
        <span className="flex flex-col leading-none">
          <span className="text-body-semibold tracking-tight text-text-primary">
            ResumeRadar
          </span>
          <span className="text-caption-2-medium text-text-tertiary">
            ATS Platform
          </span>
        </span>
      )}
    </span>
  );
}
