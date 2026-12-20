"use client";

import { useState, type FormEvent } from "react";
import { RiLogoutBoxLine, RiShieldKeyholeLine } from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Spinner } from "@/components/base/spinner/spinner";
import { toast } from "@/components/base/toast/toast";
import { AppShell } from "@/components/resumeradar/app-shell";
import { useApp } from "@/components/resumeradar/providers";
import { ApiError, loginAccount, signupAccount } from "@/lib/api";

export default function AuthPage() {
  const { user, setSession, signOut } = useApp();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await loginAccount(email, password)
          : await signupAccount(name, email, password);

      if (res.email_confirmation_required) {
        toast.success("Check your email to confirm your account.");
        return;
      }
      if (res.token) {
        setSession(res.token, res.user);
        toast.success(
          mode === "login" ? "Welcome back!" : "Account created!",
          { description: res.user.email }
        );
        setPassword("");
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Authentication failed.";
      setErrorMsg(msg);
      toast.error("Unable to sign in", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Account"
      description="Sign in to access your ResumeRadar profile and keep your workspace ready across sessions."
    >
      <div className="mx-auto w-full max-w-md py-4">
        {user ? (
          <section className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card">
            <div className="flex items-center gap-4">
              <Avatar
                initials={user.name.slice(0, 2).toUpperCase()}
                color="blue"
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-title-3-semibold text-text-primary">
                  {user.name}
                </h2>
                <p className="truncate text-body-regular text-text-secondary">
                  {user.email}
                </p>
              </div>
              <Chip variant="caption" color="lime">
                Active
              </Chip>
            </div>
            <Button
              variant="secondary"
              leadingIcon={RiLogoutBoxLine}
              onClick={async () => {
                await signOut();
                toast.success("Signed out");
              }}
            >
              Sign Out
            </Button>
          </section>
        ) : (
          <section className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card sm:p-7">
            <div className="flex items-center gap-2 text-body-semibold text-text-primary">
              <RiShieldKeyholeLine className="size-5 text-accent-500" aria-hidden />
              {mode === "login" ? "Welcome back" : "Create your account"}
            </div>

            <SegmentedControl
              selectedKeys={[mode]}
              onSelectionChange={(keys) => {
                const next = Array.from(keys)[0];
                if (next === "login" || next === "signup") {
                  setMode(next);
                  setErrorMsg(null);
                }
              }}
              aria-label="Auth mode"
              className="w-full"
            >
              <SegmentedControlItem id="login" className="flex-1">
                Sign In
              </SegmentedControlItem>
              <SegmentedControlItem id="signup" className="flex-1">
                Sign Up
              </SegmentedControlItem>
            </SegmentedControl>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "signup" && (
                <Input
                  label="Full Name"
                  placeholder="Alex Chen"
                  value={name}
                  onChange={setName}
                  isRequired
                />
              )}
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={setEmail}
                isRequired
              />
              <Input
                label="Password"
                type="password"
                placeholder={
                  mode === "signup" ? "Minimum 8 characters" : "Enter password"
                }
                value={password}
                onChange={setPassword}
                isRequired
              />

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-border-error-default bg-status-rose-background px-3.5 py-2.5 text-caption-1-medium text-status-rose-text"
                >
                  {errorMsg}
                </div>
              )}

              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Spinner size="sm" />
                    Processing…
                  </span>
                ) : mode === "login" ? (
                  "Sign In"
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>
          </section>
        )}
      </div>
    </AppShell>
  );
}
