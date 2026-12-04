import React from "react";
import type { Metadata } from "next";
import ContactPage from "@/app/contact/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Start a Project | Nexora",
  description:
    "Complete our guided multi-step project brief to configure an e-commerce growth or business growth engagement with Nexora.",
};

export default async function StartAProjectPage(props: {
  searchParams: Promise<{ audience?: string; service?: string }>;
}) {
  return <ContactPage searchParams={props.searchParams} />;
}
