import React from "react";
import { AgencyButton } from "@/components/ui/SitePrimitives";
import {
  getElementorLiveContext,
  getPublishedSpecialTemplate,
} from "@/lib/cms";
import { StudioPageRenderer } from "@/components/pages/StudioPageRenderer";

export const dynamic = "force-dynamic";

export default async function NotFoundPage() {
  const tpl = await getPublishedSpecialTemplate("ERROR_404", "/404");
  if (tpl?.document && tpl.document.root.length > 0) {
    const liveContext = await getElementorLiveContext();
    return <StudioPageRenderer document={tpl.document} liveContext={liveContext} />;
  }

  return (
    <section className="bg-[#000000] text-white min-h-[70vh] flex items-center justify-center px-4 py-20">
      <div className="max-w-xl text-center space-y-5">
        <span className="inline-block px-3.5 py-1 rounded-full border border-[#D5F36A]/45 bg-[#D5F36A]/10 text-[#D5F36A] text-xs font-bold uppercase tracking-widest">
          404 • Page Not Found
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-bold">
          This page could not be found.
        </h1>
        <p className="text-white/75 text-base">
          Explore our solutions, agency capabilities, or start a conversation
          with our team.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-4">
          <AgencyButton href="/" variant="lime">
            Back to Home
          </AgencyButton>
          <AgencyButton href="/services" variant="outline-light">
            Explore Services
          </AgencyButton>
        </div>
      </div>
    </section>
  );
}
