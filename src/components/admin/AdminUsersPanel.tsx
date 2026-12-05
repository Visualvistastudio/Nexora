"use client";

import React, { useState } from "react";
import {
  UserPlus,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Shield,
  AlertCircle,
  Clock,
  Ban,
} from "lucide-react";
import { cn } from "@/lib/cn";

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  invitedByEmail: string;
  joinedAt: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminInvitationRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  invitedByEmail: string;
  invitedByName: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Never signed in";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInvitationState(inv: AdminInvitationRecord): {
  label: "ACCEPTED" | "REVOKED" | "EXPIRED" | "PENDING";
  badgeClass: string;
} {
  if (inv.acceptedAt) {
    return {
      label: "ACCEPTED",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  if (inv.revokedAt) {
    return {
      label: "REVOKED",
      badgeClass: "bg-neutral-200 text-neutral-700 border-neutral-300",
    };
  }
  if (new Date(inv.expiresAt).getTime() < Date.now()) {
    return {
      label: "EXPIRED",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  return {
    label: "PENDING",
    badgeClass: "bg-[#D5F36A] text-[#000000] border-[#000000]/20",
  };
}

export function AdminUsersPanel({
  currentUser,
  users,
  invitations,
  dbConnected = true,
  onRefresh,
}: {
  currentUser: { email: string; name: string; role?: string };
  users: AdminUserRecord[];
  invitations: AdminInvitationRecord[];
  dbConnected?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [addMode, setAddMode] = useState<"invite" | "direct">("invite");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "EDITOR">("ADMIN");
  const [directPassword, setDirectPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [createdInvite, setCreatedInvite] = useState<{
    email: string;
    inviteUrl: string;
    emailStatus?: string;
    emailDetail?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const canManageTeam = currentUser.role !== "EDITOR";

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg("Could not copy automatically. Select the invite URL and copy it manually.");
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTeam || submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    setCreatedInvite(null);
    setCopied(false);

    try {
      if (addMode === "direct") {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: inviteEmail,
            name: inviteName,
            password: directPassword,
            role: inviteRole,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMsg(data.error || "Could not create admin account.");
          return;
        }
        setInviteEmail("");
        setInviteName("");
        setDirectPassword("");
        await onRefresh();
        return;
      }

      const res = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          name: inviteName,
          role: inviteRole,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not create admin invitation.");
        return;
      }

      setCreatedInvite({
        email: data.invitation.email,
        inviteUrl: data.inviteUrl,
        emailStatus: data.emailResult?.status,
        emailDetail: data.emailResult?.detail,
      });
      setInviteEmail("");
      setInviteName("");
      await onRefresh();
    } catch {
      setErrorMsg("Network error while sending invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendInvite = async (id: string) => {
    setBusyId(id);
    setErrorMsg("");
    setCopied(false);
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not refresh invitation link.");
        return;
      }
      setCreatedInvite({
        email: data.invitation.email,
        inviteUrl: data.inviteUrl,
        emailStatus: data.emailResult?.status,
        emailDetail: data.emailResult?.detail,
      });
      await onRefresh();
    } catch {
      setErrorMsg("Network error while refreshing invitation.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrRevokeInvite = async (id: string, isPending: boolean) => {
    const promptMsg = isPending
      ? "Revoke this invitation link? The recipient will no longer be able to join with it."
      : "Remove this invitation record from history?";
    if (!confirm(promptMsg)) return;

    setBusyId(id);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/invitations?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not update invitation.");
        return;
      }
      await onRefresh();
    } catch {
      setErrorMsg("Network error while updating invitation.");
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: { role?: string; isActive?: boolean }
  ) => {
    setBusyId(id);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not update admin account.");
        return;
      }
      await onRefresh();
    } catch {
      setErrorMsg("Network error while updating admin account.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (id: string, email: string) => {
    if (!confirm(`Permanently remove admin access for ${email}?`)) return;
    setBusyId(id);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/users?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not delete admin account.");
        return;
      }
      await onRefresh();
    } catch {
      setErrorMsg("Network error while removing admin account.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {errorMsg ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Invite / Create New Admin Card */}
      <div className="rounded-2xl border border-[#252525]/15 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#000000] flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              <span>Add or Invite Admin</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#252525]/70 mt-1">
              Send a 7-day onboarding invitation link or add a new admin account
              directly to the dashboard.
            </p>
          </div>
          {canManageTeam && dbConnected ? (
            <div className="flex items-center gap-1 bg-[#F7F5EF] p-1 rounded-full border border-[#252525]/15 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAddMode("invite")}
                className={cn(
                  "px-3.5 py-1.5 rounded-full cursor-pointer",
                  addMode === "invite"
                    ? "bg-[#000000] text-[#D5F36A]"
                    : "text-[#252525]/75"
                )}
              >
                Invite via Link
              </button>
              <button
                type="button"
                onClick={() => setAddMode("direct")}
                className={cn(
                  "px-3.5 py-1.5 rounded-full cursor-pointer",
                  addMode === "direct"
                    ? "bg-[#000000] text-[#D5F36A]"
                    : "text-[#252525]/75"
                )}
              >
                Create Directly
              </button>
            </div>
          ) : null}
        </div>

        {!dbConnected ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
            Invitations require a writable PostgreSQL / SQLite database connection.
          </p>
        ) : !canManageTeam ? (
          <p className="text-xs text-[#252525]/70 bg-[#F7F5EF] rounded-xl p-3">
            You are signed in with Editor access. Ask an Owner or Admin to send new invitations.
          </p>
        ) : (
          <form
            onSubmit={handleCreateInvite}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className={addMode === "direct" ? "md:col-span-3" : "md:col-span-5"}>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@nexora.agency"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                {addMode === "direct" ? "Full Name *" : "Name (Optional)"}
              </label>
              <input
                type="text"
                required={addMode === "direct"}
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
              />
            </div>
            {addMode === "direct" ? (
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={directPassword}
                  onChange={(e) => setDirectPassword(e.target.value)}
                  placeholder="8+ chars"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm"
                />
              </div>
            ) : null}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#252525]/75 mb-1">
                Role
              </label>
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as "ADMIN" | "EDITOR")
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#252525]/20 bg-white text-sm"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="EDITOR">EDITOR</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full px-4 py-2.5 rounded-xl bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : addMode === "direct"
                  ? "Add Admin"
                  : "Send Invite"}
              </button>
            </div>
          </form>
        )}

        {createdInvite ? (
          <div className="p-4 rounded-xl bg-[#F7F5EF] border border-[#000000]/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#000000]">
                Invitation ready for {createdInvite.email}
              </p>
              <span
                className={cn(
                  "text-[11px] font-bold px-2.5 py-0.5 rounded-full",
                  createdInvite.emailStatus === "SENT"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {createdInvite.emailStatus === "SENT"
                  ? "Email Sent Automatically"
                  : "Copy & Share Link Manually (SMTP Not Configured)"}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                readOnly
                value={createdInvite.inviteUrl}
                onClick={(e) => e.currentTarget.select()}
                className="flex-1 px-3 py-2 rounded-lg border border-[#252525]/20 bg-white font-mono text-xs text-[#252525]"
              />
              <button
                type="button"
                onClick={() => handleCopy(createdInvite.inviteUrl)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#D5F36A] text-[#000000] text-xs font-bold cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>
            {createdInvite.emailDetail && createdInvite.emailStatus !== "SENT" ? (
              <p className="text-[11px] text-[#252525]/70">
                Email note: {createdInvite.emailDetail}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Admins List */}
      <div className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden">
        <div className="p-5 border-b border-[#252525]/10 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#000000] flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span>Admin Team ({users.length})</span>
            </h3>
            <p className="text-xs text-[#252525]/65 mt-0.5">
              Tracks when each admin joined and their latest sign-in / dashboard session.
            </p>
          </div>
        </div>

        {users.length === 0 ? (
          <p className="p-6 text-sm text-[#252525]/65">
            No persisted admin records available in read-only mode.
          </p>
        ) : (
          <div className="divide-y divide-[#252525]/10">
            {users.map((admin) => {
              const isSelf =
                admin.email.toLowerCase() === currentUser.email.toLowerCase();
              const isOwner = admin.role === "OWNER";
              const isBusy = busyId === admin.id;

              return (
                <div
                  key={admin.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-base text-[#000000]">
                        {admin.name}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F7F5EF] border border-[#252525]/15 font-bold text-[#000000]">
                        {admin.role}
                      </span>
                      {isSelf ? (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#000000] text-[#D5F36A]">
                          You
                        </span>
                      ) : null}
                      {!admin.isActive ? (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                          Deactivated
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs text-[#252525]/75">{admin.email}</p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-[#252525]/70">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#000000]/60" />
                        <strong>Joined:</strong> {formatDateTime(admin.joinedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#000000]/60" />
                        <strong>Last Joined:</strong>{" "}
                        {formatDateTime(admin.lastLoginAt)}
                      </span>
                      <span>
                        <strong>Invited by:</strong>{" "}
                        {admin.invitedByEmail || "Initial Setup"}
                      </span>
                    </div>
                  </div>

                  {canManageTeam && !isOwner && !isSelf ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        disabled={isBusy}
                        value={admin.role}
                        onChange={(e) =>
                          handleUpdateUser(admin.id, { role: e.target.value })
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#252525]/20 bg-white text-xs font-semibold"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="EDITOR">EDITOR</option>
                      </select>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleUpdateUser(admin.id, {
                            isActive: !admin.isActive,
                          })
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#252525]/20 text-xs font-semibold hover:border-[#000000] cursor-pointer disabled:opacity-50"
                      >
                        {admin.isActive ? "Deactivate" : "Reactivate"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        aria-label={`Remove ${admin.email}`}
                        onClick={() => handleDeleteUser(admin.id, admin.email)}
                        className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invitations History */}
      <div className="rounded-2xl border border-[#252525]/15 bg-white overflow-hidden">
        <div className="p-5 border-b border-[#252525]/10">
          <h3 className="font-display text-lg font-bold text-[#000000]">
            Invitations ({invitations.length})
          </h3>
          <p className="text-xs text-[#252525]/65 mt-0.5">
            Track pending, accepted, expired, and revoked invitations.
          </p>
        </div>

        {invitations.length === 0 ? (
          <p className="p-6 text-sm text-[#252525]/65">
            No admin invitations have been sent yet.
          </p>
        ) : (
          <div className="divide-y divide-[#252525]/10">
            {invitations.map((inv) => {
              const state = getInvitationState(inv);
              const isPending = state.label === "PENDING";
              const isBusy = busyId === inv.id;

              return (
                <div
                  key={inv.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#000000]">
                        {inv.name ? `${inv.name} (${inv.email})` : inv.email}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border",
                          state.badgeClass
                        )}
                      >
                        {state.label}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F7F5EF] text-[#252525]">
                        {inv.role}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#252525]/70">
                      <span>
                        <strong>Invited by:</strong>{" "}
                        {inv.invitedByName || inv.invitedByEmail}
                      </span>
                      <span>
                        <strong>Sent:</strong> {formatDateTime(inv.createdAt)}
                      </span>
                      {inv.acceptedAt ? (
                        <span>
                          <strong>Joined:</strong>{" "}
                          {formatDateTime(inv.acceptedAt)}
                        </span>
                      ) : (
                        <span>
                          <strong>Expires:</strong>{" "}
                          {formatDateTime(inv.expiresAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {canManageTeam ? (
                    <div className="flex items-center gap-2">
                      {isPending ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResendInvite(inv.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#252525]/20 text-xs font-semibold hover:border-[#000000] cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Resend / New Link</span>
                        </button>
                      ) : null}

                      {state.label !== "ACCEPTED" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleDeleteOrRevokeInvite(inv.id, isPending)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {isPending ? (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
