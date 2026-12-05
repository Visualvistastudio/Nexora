"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserCheck,
  AlertCircle,
  Loader2,
  ArrowRight,
  Lock,
} from "lucide-react";

interface InviteMeta {
  email: string;
  name: string;
  role: string;
  invitedByName: string;
  invitedByEmail: string;
  expiresAt: string;
}

export function AcceptInviteClient({ token }: { token: string }) {
  const router = useRouter();
  const [checking, setChecking] = useState(Boolean(token));
  const [invite, setInvite] = useState<InviteMeta | null>(null);
  const [loadError, setLoadError] = useState(
    token ? "" : "No invitation token provided in this link."
  );

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;

    fetch(`/api/admin/invitations/accept?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.valid) {
          setLoadError(data?.error || "Invitation is invalid or has expired.");
          return;
        }
        setInvite(data.invitation);
        setName(data.invitation.name || "");
      })
      .catch(() => {
        setLoadError("Could not validate your invitation link.");
      })
      .finally(() => {
        setChecking(false);
      });
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || "Failed to accept invitation.");
        setSubmitting(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setSubmitError("Network error while creating your admin account.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/[0.04] p-8 sm:p-10">
        {checking ? (
          <div className="py-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#D5F36A] mx-auto" />
            <p className="text-sm text-white/75">Validating your invitation...</p>
          </div>
        ) : loadError ? (
          <div className="space-y-5">
            <div className="w-11 h-11 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">
                Invitation Unavailable
              </h1>
              <p className="mt-2 text-sm text-white/75 leading-relaxed">
                {loadError}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D5F36A] text-[#000000] text-xs font-bold"
              >
                <span>Go to Admin Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/"
                className="inline-flex items-center px-5 py-2.5 rounded-full border border-white/20 text-xs font-semibold text-white/80 hover:text-white"
              >
                Back to Site
              </Link>
            </div>
          </div>
        ) : invite ? (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-[#D5F36A] text-[#000000] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#D5F36A]">
                  Nexora Studio Invite • {invite.role}
                </p>
                <h1 className="font-display text-2xl font-bold">
                  Join Admin Team
                </h1>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-white/75 mb-6 leading-relaxed">
              Invited by{" "}
              <strong className="text-white">
                {invite.invitedByName || invite.invitedByEmail}
              </strong>{" "}
              for <strong className="text-[#D5F36A]">{invite.email}</strong>.
              Complete your profile below to join.
            </p>

            {submitError ? (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-400/50 bg-red-500/15 p-3.5 flex items-center gap-2.5 text-sm text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5">
                  Invited Email
                </label>
                <input
                  readOnly
                  value={invite.email}
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white/70"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5"
                >
                  Your Full Name *
                </label>
                <input
                  id="invite-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white focus:border-[#D5F36A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5"
                >
                  Create Password (8+ characters) *
                </label>
                <input
                  id="invite-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white focus:border-[#D5F36A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-confirm"
                  className="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5"
                >
                  Confirm Password *
                </label>
                <input
                  id="invite-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.06] border border-white/20 text-sm text-white focus:border-[#D5F36A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-[#D5F36A] text-[#000000] font-bold text-sm flex items-center justify-center gap-2 hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Activating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Accept &amp; Enter CMS</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
