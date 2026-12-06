"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Edit3,
  Globe,
  LayoutDashboard,
  Layers,
  LogOut,
  MousePointerClick,
  Plus,
  Search,
  Shield,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  QuickEditOverlay,
  type RouteContextData,
} from "@/components/admin/QuickEditOverlay";

export function FrontEndAdminBar({
  user,
}: {
  user: { email: string; name: string; role: string };
}) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [context, setContext] = useState<RouteContextData | null>(null);
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  const hiddenRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/preview");

  useEffect(() => {
    if (hiddenRoute) return;
    let active = true;
    fetch(`/api/admin/route-context?path=${encodeURIComponent(pathname)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setContext(data as RouteContextData);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [pathname, hiddenRoute]);

  if (hiddenRoute) {
    return null;
  }

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  };

  const canGlobal = context?.permissions?.["template:global_edit"] !== false;
  const canDynamic = context?.permissions?.["template:dynamic_edit"] !== false;

  return (
    <>
      <div
        data-nexora-admin-bar="true"
        role="region"
        aria-label="Administrator Editing Toolbar"
        className="fixed top-0 left-0 right-0 z-[100] h-10 bg-[#0A0A0A] text-white border-b border-[#D5F36A]/35 px-3 sm:px-4 flex items-center justify-between gap-2 text-xs shadow-lg"
      >
        {/* Left Navigation & Direct Edit Targets */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 font-bold text-[#D5F36A] shrink-0"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>

          <Link
            href={context?.editTargets.editPageUrl || "/admin?tab=pages"}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-white/10 font-semibold shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#D5F36A]" />
            <span>Edit Page</span>
          </Link>

          {canGlobal ? (
            <>
              <Link
                href={
                  context?.editTargets.editHeaderUrl ||
                  "/admin?tab=pages&studioSubTab=theme"
                }
                title="Shared Global Header Template (affects all matching pages)"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-white/10 font-semibold shrink-0"
              >
                <Globe className="w-3 h-3 text-amber-300" />
                <span>Edit Header</span>
              </Link>
              <Link
                href={
                  context?.editTargets.editFooterUrl ||
                  "/admin?tab=pages&studioSubTab=theme"
                }
                title="Shared Global Footer Template (affects all matching pages)"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-white/10 font-semibold shrink-0"
              >
                <Globe className="w-3 h-3 text-amber-300" />
                <span>Edit Footer</span>
              </Link>
            </>
          ) : null}

          {context?.editTargets.editTemplateUrl && canDynamic ? (
            <Link
              href={context.editTargets.editTemplateUrl}
              title="Edit Shared Dynamic Template"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400/15 border border-amber-300/35 text-amber-200 hover:bg-amber-400/25 font-semibold shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Edit Template</span>
            </Link>
          ) : null}

          {context?.editTargets.editContentUrl ? (
            <Link
              href={context.editTargets.editContentUrl}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 font-semibold shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#D5F36A]" />
              <span>Edit Content</span>
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => setQuickEditMode((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer shrink-0",
              quickEditMode
                ? "bg-[#D5F36A] text-[#000000]"
                : "border border-white/25 hover:border-[#D5F36A]"
            )}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>{quickEditMode ? "Quick Edit ON" : "Quick Edit"}</span>
          </button>

          {/* + New Menu */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setNewMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-white/10 font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {newMenuOpen ? (
              <div className="absolute left-0 top-full mt-1 w-48 rounded-xl bg-[#111111] border border-white/20 shadow-2xl py-1.5 z-50">
                <Link
                  href="/admin?tab=pages"
                  onClick={() => setNewMenuOpen(false)}
                  className="block px-3.5 py-1.5 hover:bg-white/10"
                >
                  New Website Page
                </Link>
                <Link
                  href="/admin?tab=content&resource=projects"
                  onClick={() => setNewMenuOpen(false)}
                  className="block px-3.5 py-1.5 hover:bg-white/10"
                >
                  New Portfolio Project
                </Link>
                <Link
                  href="/admin?tab=content&resource=services"
                  onClick={() => setNewMenuOpen(false)}
                  className="block px-3.5 py-1.5 hover:bg-white/10"
                >
                  New Service
                </Link>
                <Link
                  href="/admin?tab=content&resource=articles"
                  onClick={() => setNewMenuOpen(false)}
                  className="block px-3.5 py-1.5 hover:bg-white/10"
                >
                  New Article
                </Link>
                <Link
                  href="/admin?tab=pages&studioSubTab=custom-types"
                  onClick={() => setNewMenuOpen(false)}
                  className="block px-3.5 py-1.5 hover:bg-white/10"
                >
                  Manage Custom Types
                </Link>
                <Link
                  href="/search"
                  onClick={() => setNewMenuOpen(false)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 hover:bg-white/10 border-t border-white/10 mt-1 pt-2"
                >
                  <Search className="w-3 h-3" />
                  <span>Site Search Archive</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right User Status & Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {context?.is404 ? (
            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-200 text-[10px] font-bold uppercase">
              404 Route
            </span>
          ) : context?.page ? (
            <span
              className={cn(
                "hidden lg:inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                context.page.status === "PUBLISHED"
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "bg-amber-500/20 text-amber-200"
              )}
            >
              {context.page.status}
            </span>
          ) : null}

          <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase text-[#D5F36A]">
            <Shield className="w-3 h-3" />
            <span>{user.role || "ADMIN"}</span>
          </span>

          <span className="hidden lg:inline text-white/75 truncate max-w-[140px]">
            {user.name || user.email}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-red-500/20 text-white/80 hover:text-red-200 cursor-pointer"
            title="Logout of Admin Bar"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Preserve layout spacing under the fixed Front-End Admin Bar */}
      <div className="h-10 shrink-0" aria-hidden="true" />

      {quickEditMode && context ? (
        <QuickEditOverlay
          context={context}
          onCloseMode={() => setQuickEditMode(false)}
        />
      ) : null}
    </>
  );
}
