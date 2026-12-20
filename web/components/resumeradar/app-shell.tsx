"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import {
  RiArrowRightLine,
  RiCloseLine,
  RiMenuLine,
  RiSettings3Line,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "@/components/base/buttons/button";
import { BrandLogo } from "@/components/resumeradar/brand-logo";
import { useApp } from "@/components/resumeradar/providers";
import { cx } from "@/utils/cx";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/analyze", label: "Analyze" },
  { href: "/builder", label: "Builder" },
  { href: "/history", label: "History" },
];

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div className="flex min-h-screen w-full flex-col bg-background-full">
      {/* Scroll progress indicator */}
      <motion.div
        aria-hidden
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-accent-500 print:hidden"
      />

      {/* Floating Glass Top Navigation */}
      <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 print:hidden">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 rounded-2xl border border-border-button-default bg-background-primary-default/80 px-3.5 shadow-card backdrop-blur-xl sm:px-4">
          {/* Left: Brand */}
          <Link
            href="/"
            className="shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <BrandLogo />
          </Link>

          {/* Center: Pill Navigation with Animated Active Highlight */}
          <nav
            className="hidden items-center gap-1 rounded-xl bg-background-secondary-default/80 p-1 md:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cx(
                    "relative rounded-lg px-3.5 py-1.5 text-body-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                    isActive
                      ? "text-text-primary"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="rr-top-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-lg bg-background-primary-default shadow-xs border border-separator-border"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Minimal Product Actions */}
          <div className="flex items-center gap-1.5">
            <ThemeToggle collapsed />

            <Link
              href="/settings"
              aria-label="Preferences"
              title="Preferences"
              className={cx(
                "hidden size-9 items-center justify-center rounded-2lg text-foreground-icon-secondary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-foreground-icon-primary sm:flex outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                pathname.startsWith("/settings") &&
                  "bg-background-secondary-default text-foreground-icon-primary"
              )}
            >
              <RiSettings3Line className="size-5" aria-hidden />
            </Link>

            {user ? (
              <Link
                href="/auth"
                className="flex items-center gap-2 rounded-xl border border-border-button-default bg-background-primary-default py-1 ps-1 pe-2.5 transition-colors hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <Avatar
                  initials={user.name.slice(0, 2).toUpperCase()}
                  color="blue"
                  size="sm"
                />
                <span className="hidden max-w-[96px] truncate text-caption-1-semibold text-text-primary sm:inline">
                  {user.name}
                </span>
              </Link>
            ) : (
              <Link href="/auth" className="hidden sm:inline-flex">
                <Button variant="secondary" size="small">
                  Sign in
                </Button>
              </Link>
            )}

            <Link href="/analyze" className="hidden lg:inline-flex">
              <Button
                variant="primary"
                size="small"
                trailingIcon={RiArrowRightLine}
              >
                Analyze
              </Button>
            </Link>

            <Button
              variant="secondary"
              size="small"
              iconOnly
              leadingIcon={mobileOpen ? RiCloseLine : RiMenuLine}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="md:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
            />
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-2 max-w-[1320px] overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default p-3 shadow-lg md:hidden"
            >
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cx(
                        "rounded-xl px-3.5 py-2.5 text-body-medium transition-colors",
                        isActive
                          ? "bg-accent-600 text-text-white"
                          : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="my-1.5 border-t border-separator-border" />
                <div className="flex items-center justify-between gap-2 px-1">
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="text-body-medium text-text-secondary hover:text-text-primary"
                  >
                    Preferences
                  </Link>
                  <Link href="/auth" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" size="small">
                      {user ? user.name : "Sign in"}
                    </Button>
                  </Link>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 lg:pt-8 print:max-w-none print:p-0">
        {(title || actions) && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
            <div className="flex min-w-0 flex-col gap-1">
              {title && (
                <h1 className="text-title-1-semibold tracking-tight text-text-primary">
                  {title}
                </h1>
              )}
              {description && (
                <p className="max-w-2xl text-body-regular text-text-secondary">
                  {description}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {actions}
              </div>
            )}
          </div>
        )}
        {children}
      </main>

      {/* Minimal Production Footer */}
      <footer className="mt-auto border-t border-separator-border bg-background-primary-default/50 print:hidden">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-col gap-2">
            <BrandLogo />
            <p className="text-caption-1-regular text-text-tertiary">
              Resume analysis, ATS diagnostics, and clean Word export — built for
              modern job seekers.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-5 text-caption-1-medium text-text-secondary">
            <Link href="/" className="transition-colors hover:text-text-primary">
              Overview
            </Link>
            <Link
              href="/analyze"
              className="transition-colors hover:text-text-primary"
            >
              Analyze
            </Link>
            <Link
              href="/builder"
              className="transition-colors hover:text-text-primary"
            >
              Builder
            </Link>
            <Link
              href="/history"
              className="transition-colors hover:text-text-primary"
            >
              History
            </Link>
            <Link
              href="/settings"
              className="transition-colors hover:text-text-primary"
            >
              Preferences
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
