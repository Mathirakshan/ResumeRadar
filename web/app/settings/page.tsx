"use client";

import Link from "next/link";
import { RiDeleteBinLine, RiLock2Line, RiPaletteLine, RiUserLine } from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Button } from "@/components/base/buttons/button";
import { toast } from "@/components/base/toast/toast";
import { AppShell } from "@/components/resumeradar/app-shell";
import { useApp } from "@/components/resumeradar/providers";
import { clearScans } from "@/lib/storage";

export default function SettingsPage() {
  const { user } = useApp();

  return (
    <AppShell
      title="Preferences"
      description="Customize your appearance, manage saved browser data, and control your account settings."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card">
          <div className="flex items-center gap-2">
            <RiPaletteLine className="size-5 text-accent-500" aria-hidden />
            <h2 className="text-title-3-semibold text-text-primary">
              Appearance
            </h2>
          </div>
          <p className="text-body-regular text-text-secondary">
            Switch between crisp Light mode and focus-friendly Dark mode anytime.
          </p>
          <div className="rounded-2xl border border-separator-border bg-background-secondary-default/40 p-2">
            <ThemeToggle />
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card">
          <div className="flex items-center gap-2">
            <RiUserLine className="size-5 text-accent-500" aria-hidden />
            <h2 className="text-title-3-semibold text-text-primary">
              Account
            </h2>
          </div>
          <p className="text-body-regular text-text-secondary">
            {user
              ? `Signed in as ${user.name} (${user.email}).`
              : "You are currently browsing as a guest. Sign in to manage your profile."}
          </p>
          <div>
            <Link href="/auth">
              <Button variant="secondary" size="small">
                {user ? "Manage Account" : "Sign In"}
              </Button>
            </Link>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card md:col-span-2">
          <div className="flex items-center gap-2">
            <RiLock2Line className="size-5 text-status-lime-text" aria-hidden />
            <h2 className="text-title-3-semibold text-text-primary">
              Privacy & Local Data
            </h2>
          </div>
          <p className="max-w-2xl text-body-regular text-text-secondary">
            Uploaded resumes are processed purely in memory and never saved to
            our servers. Your scan history and resume builder drafts live
            privately inside your browser storage.
          </p>
          <div>
            <Button
              variant="danger"
              size="small"
              leadingIcon={RiDeleteBinLine}
              onClick={() => {
                clearScans();
                toast.success("Saved scan history cleared");
              }}
            >
              Clear Scan History
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
