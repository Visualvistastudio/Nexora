import React from "react";
import type { Metadata } from "next";
import { AcceptInviteClient } from "@/components/admin/AcceptInviteClient";

export const metadata: Metadata = {
  title: "Accept Admin Invitation | Nexora",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return <AcceptInviteClient token={token} />;
}
