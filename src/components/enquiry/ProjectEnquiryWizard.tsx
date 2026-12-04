"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit3,
  MailCheck,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/cn";

interface ProjectEnquiryWizardProps {
  budgetOptions: string[];
  timelineOptions: string[];
  initialAudience?: string;
  initialService?: string;
  notificationEmail: string;
}

const STEPS = [
  { number: 1, title: "Contact" },
  { number: 2, title: "Business" },
  { number: 3, title: "Challenge" },
  { number: 4, title: "Services" },
  { number: 5, title: "Project" },
  { number: 6, title: "Review" },
];

const CHALLENGE_OPTIONS = [
  "New website",
  "Website redesign",
  "Shopify development",
  "Conversion optimisation",
  "Email marketing",
  "Lead generation",
  "Advertising",
  "SEO",
  "Other",
];

const SERVICE_OPTIONS = [
  "Shopify",
  "WordPress",
  "Website design",
  "Landing pages",
  "Klaviyo",
  "Email marketing",
  "Social media marketing",
  "Meta Ads",
  "Google Ads",
  "SEO",
  "CRO",
  "Other",
];

const SERVICE_MATCH_RULES: Array<{ keywords: string[]; targets: string[] }> = [
  { keywords: ["shopify"], targets: ["Shopify"] },
  { keywords: ["wordpress"], targets: ["WordPress"] },
  { keywords: ["website design", "web design"], targets: ["Website design"] },
  { keywords: ["landing page"], targets: ["Landing pages"] },
  { keywords: ["klaviyo"], targets: ["Klaviyo", "Email marketing"] },
  { keywords: ["email marketing"], targets: ["Email marketing"] },
  { keywords: ["social media"], targets: ["Social media marketing"] },
  { keywords: ["meta ad", "meta advertising"], targets: ["Meta Ads"] },
  { keywords: ["google ad", "google advertising"], targets: ["Google Ads"] },
  { keywords: ["digital marketing"], targets: ["Meta Ads", "Google Ads", "Social media marketing"] },
  { keywords: ["seo", "search engine"], targets: ["SEO"] },
  { keywords: ["cro", "conversion rate"], targets: ["CRO"] },
];

function matchInitialServices(
  initialService?: string,
  initialAudience?: string
): string[] {
  if (initialService) {
    const lower = initialService.toLowerCase();
    const matched = new Set<string>();
    for (const rule of SERVICE_MATCH_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        rule.targets.forEach((t) => matched.add(t));
      }
    }
    if (matched.size > 0) return Array.from(matched);
    const direct = SERVICE_OPTIONS.filter((opt) =>
      lower.includes(opt.toLowerCase())
    );
    if (direct.length > 0) return direct;
  }

  if (initialAudience === "ecommerce") return ["Shopify"];
  if (initialAudience === "business") return ["Website design"];
  return [];
}

export function ProjectEnquiryWizard({
  budgetOptions,
  timelineOptions,
  initialAudience,
  initialService,
  notificationEmail,
}: ProjectEnquiryWizardProps) {
  const prefersReduced = useReducedMotion();
  const defaultBusinessType =
    initialAudience === "ecommerce"
      ? "E-commerce"
      : initialAudience === "business"
      ? "Service business"
      : "E-commerce";

  const defaultServices = matchInitialServices(initialService, initialAudience);

  const [step, setStep] = useState(1);
  const [hasStarted, setHasStarted] = useState(false);

  // Form state
  const [hpField, setHpField] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [phone, setPhone] = useState("");

  const [businessType, setBusinessType] = useState<
    "E-commerce" | "Service business" | "Startup" | "Other"
  >(defaultBusinessType);
  const [businessStage, setBusinessStage] = useState("");
  const [industry, setIndustry] = useState("");

  // Conditional details
  const [ecomPlatform, setEcomPlatform] = useState("Shopify");
  const [storeUrl, setStoreUrl] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [productRange, setProductRange] = useState("");
  const [ecomChallenge, setEcomChallenge] = useState("");

  const [bizWebsiteStatus, setBizWebsiteStatus] = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [leadGenApproach, setLeadGenApproach] = useState("");
  const [bizMainChallenge, setBizMainChallenge] = useState("");

  const [mainChallenge, setMainChallenge] = useState("");
  const [servicesRequested, setServicesRequested] = useState<string[]>(
    defaultServices
  );
  const [projectDescription, setProjectDescription] = useState("");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [budgetRange, setBudgetRange] = useState(budgetOptions[0] || "");
  const [preferredTimeline, setPreferredTimeline] = useState(
    timelineOptions[0] || ""
  );
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    referenceCode: string;
    destinationEmail: string;
    emailDeliveryStatus: string;
    emailDeliveryDetail?: string;
  } | null>(null);

  const markStarted = () => {
    if (!hasStarted) {
      setHasStarted(true);
      trackEvent({
        eventName: "form_started",
        audience: businessType,
      });
    }
  };

  const toggleService = (item: string) => {
    setServicesRequested((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.servicesRequested;
      return next;
    });
  };

  const validateCurrentStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (fullName.trim().length < 2) {
        nextErrors.fullName = "Please enter your full name.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        nextErrors.email = "Please enter a valid business email address.";
      }
      if (!company.trim()) {
        nextErrors.company = "Please enter your company or brand name.";
      }
      if (websiteUrl.trim()) {
        try {
          const normalized = websiteUrl.trim().startsWith("http")
            ? websiteUrl.trim()
            : `https://${websiteUrl.trim()}`;
          const u = new URL(normalized);
          if (!u.hostname.includes(".")) {
            nextErrors.websiteUrl = "Please enter a valid domain URL.";
          }
        } catch {
          nextErrors.websiteUrl = "Please enter a valid website URL.";
        }
      }
    }

    if (targetStep === 3 && !mainChallenge.trim()) {
      nextErrors.mainChallenge = "Please choose your primary challenge.";
    }

    if (targetStep === 4 && servicesRequested.length === 0) {
      nextErrors.servicesRequested =
        "Please select at least one service area.";
    }

    if (targetStep === 5) {
      if (projectDescription.trim().length < 15) {
        nextErrors.projectDescription =
          "Please share at least 15 characters describing your project.";
      }
      if (desiredOutcome.trim().length < 8) {
        nextErrors.desiredOutcome =
          "Please share the primary business outcome you want to achieve.";
      }
    }

    if (targetStep === 6 && !privacyConsent) {
      nextErrors.privacyConsent =
        "Please confirm privacy consent before submitting.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      trackEvent({
        eventName: "form_validation_error",
        label: `step_${targetStep}_${Object.keys(nextErrors).join(",")}`,
      });
      return false;
    }

    setErrors({});
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep(step)) return;
    trackEvent({
      eventName: "form_step_completed",
      label: `step_${step}`,
      audience: businessType,
    });
    setStep((prev) => Math.min(6, prev + 1));
  };

  const handleBack = () => {
    setErrors({});
    setStep((prev) => Math.max(1, prev - 1));
  };

  const buildConditionalDetails = (): Record<string, string> => {
    if (businessType === "E-commerce") {
      return {
        "E-commerce Platform": ecomPlatform,
        "Store URL": storeUrl,
        "Product Category": productCategory,
        "Product Range": productRange,
        "Primary Store Challenge": ecomChallenge,
      };
    }
    return {
      "Current Website Status": bizWebsiteStatus,
      "Service Category": serviceCategory,
      "Current Lead Gen Approach": leadGenApproach,
      "Primary Business Challenge": bizMainChallenge,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateCurrentStep(6)) return;

    setIsSubmitting(true);
    setSubmitError("");
    trackEvent({
      eventName: "form_submitted",
      audience: businessType,
      label: servicesRequested.join(","),
    });

    try {
      const searchParams =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;
      const utmParams: Record<string, string> = {};
      if (searchParams) {
        ["utm_source", "utm_medium", "utm_campaign"].forEach((k) => {
          const val = searchParams.get(k);
          if (val) utmParams[k] = val;
        });
      }

      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hpField,
          fullName,
          email,
          company,
          websiteUrl,
          phone,
          businessType,
          businessStage,
          industry,
          mainChallenge,
          servicesRequested,
          conditionalDetails: buildConditionalDetails(),
          projectDescription,
          desiredOutcome,
          budgetRange,
          preferredTimeline,
          privacyConsent,
          acquisitionSource:
            initialAudience || document.referrer || "direct",
          utmParams,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data?.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setSubmitError(
          data?.error || "Submission failed. Please check your entries."
        );
        setIsSubmitting(false);
        return;
      }

      trackEvent({
        eventName: "form_completed",
        audience: businessType,
        label: data.referenceCode,
      });

      setSubmittedResult({
        referenceCode: data.referenceCode,
        destinationEmail: data.destinationEmail || notificationEmail,
        emailDeliveryStatus: data.emailDeliveryStatus,
        emailDeliveryDetail: data.emailDeliveryDetail,
      });
    } catch {
      setSubmitError(
        "Network error while submitting your enquiry. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[#000000]/20 bg-white p-8 sm:p-12 text-center space-y-6"
      >
        <div className="w-16 h-16 rounded-full bg-[#D5F36A] text-[#000000] flex items-center justify-center mx-auto">
          <MailCheck className="w-8 h-8" />
        </div>
        <div>
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold uppercase tracking-wider mb-3">
            Reference: {submittedResult.referenceCode}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#000000]">
            Project enquiry received.
          </h2>
          <p className="mt-3 text-base text-[#252525]/80 max-w-xl mx-auto leading-relaxed">
            Thank you, {fullName}. Your brief for <strong>{company}</strong>{" "}
            has been recorded and routed to our team at{" "}
            <strong className="text-[#000000]">
              {submittedResult.destinationEmail}
            </strong>
            .
          </p>
          {submittedResult.emailDeliveryStatus !== "SENT" ? (
            <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 max-w-lg mx-auto">
              Saved in CMS ({submittedResult.referenceCode}). Live email forwarding
              requires <code className="font-mono font-bold">SMTP_PASS</code> or{" "}
              <code className="font-mono font-bold">RESEND_API_KEY</code> in
              server environment variables.
            </p>
          ) : null}
        </div>
        <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-5 max-w-lg mx-auto text-left text-sm space-y-2">
          <p className="font-bold text-[#000000]">What happens next?</p>
          <p className="text-[#252525]/80">
            1. We review your current website or storefront and stated goals.
          </p>
          <p className="text-[#252525]/80">
            2. We reply to <strong>{email}</strong> with clear scope options
            and recommended next steps.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-4">
          <Link
            href="/work"
            className="px-6 py-3 rounded-full bg-[#000000] text-[#D5F36A] text-sm font-bold"
          >
            Explore Our Work
          </Link>
          <Link
            href="/insights"
            className="px-6 py-3 rounded-full border border-[#252525]/25 text-sm font-semibold text-[#000000]"
          >
            Read Growth Insights
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-[#252525]/15 bg-white p-6 sm:p-10 shadow-sm"
    >
      {/* Hidden anti-spam honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="hpField">Leave this empty</label>
        <input
          id="hpField"
          name="hpField"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={hpField}
          onChange={(e) => setHpField(e.target.value)}
        />
      </div>

      {/* Stepper Header */}
      <div className="mb-8 pb-6 border-b border-[#252525]/15">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#000000]/65 mb-3">
          <span>
            Step {step} of {STEPS.length}
          </span>
          <span>{STEPS[step - 1].title}</span>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {STEPS.map((s) => (
            <button
              key={s.number}
              type="button"
              disabled={s.number > step}
              onClick={() => {
                if (s.number < step) setStep(s.number);
              }}
              className={cn(
                "text-left group cursor-pointer disabled:cursor-default"
              )}
            >
              <div
                className={cn(
                  "h-2 rounded-full transition-colors",
                  s.number < step
                    ? "bg-[#D5F36A] border border-[#000000]/30"
                    : s.number === step
                    ? "bg-[#000000]"
                    : "bg-[#252525]/10"
                )}
              />
              <span
                className={cn(
                  "hidden sm:block mt-1.5 text-[11px] font-semibold",
                  s.number === step ? "text-[#000000]" : "text-[#252525]/55"
                )}
              >
                {s.number}. {s.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-300 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={prefersReduced ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
          transition={{ duration: 0.22 }}
          className="space-y-6"
        >
          {/* STEP 1: CONTACT */}
          {step === 1 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Contact Information
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Tell us who we should reply to regarding your project.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Full name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      markStarted();
                      setFullName(e.target.value);
                    }}
                    placeholder="Alex Morgan"
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                  {errors.fullName ? (
                    <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Business email *
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      markStarted();
                      setEmail(e.target.value);
                    }}
                    placeholder="alex@company.com"
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                  {errors.email ? (
                    <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="company"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Company / brand name *
                  </label>
                  <input
                    id="company"
                    type="text"
                    required
                    value={company}
                    onChange={(e) => {
                      markStarted();
                      setCompany(e.target.value);
                    }}
                    placeholder="Brand or company name"
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                  {errors.company ? (
                    <p className="mt-1 text-xs text-red-600">{errors.company}</p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="websiteUrl"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Website URL (if active)
                  </label>
                  <input
                    id="websiteUrl"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourbrand.com"
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                  {errors.websiteUrl ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.websiteUrl}
                    </p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="phone"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Phone number (optional)
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+44 / +1 ..."
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* STEP 2: BUSINESS INFO + CONDITIONAL PATHWAY */}
          {step === 2 ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Business Profile
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Questions adapt automatically based on your business model.
                </p>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#000000] mb-2">
                  Business type *
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      "E-commerce",
                      "Service business",
                      "Startup",
                      "Other",
                    ] as const
                  ).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setBusinessType(bt)}
                      className={cn(
                        "py-3 px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer",
                        businessType === bt
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-[#F7F5EF] text-[#252525] border-[#252525]/15 hover:border-[#000000]"
                      )}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="businessStage"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Business stage
                  </label>
                  <select
                    id="businessStage"
                    value={businessStage}
                    onChange={(e) => setBusinessStage(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm bg-white focus:border-[#000000] focus:outline-none"
                  >
                    <option value="">Select stage</option>
                    <option value="Pre-launch / Preparing to launch">
                      Pre-launch / Preparing to launch
                    </option>
                    <option value="Early traction">Early traction</option>
                    <option value="Growing & scaling">Growing &amp; scaling</option>
                    <option value="Established organisation">
                      Established organisation
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="industry"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Industry / sector
                  </label>
                  <input
                    id="industry"
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder={
                      businessType === "E-commerce"
                        ? "e.g. Beauty & Skincare, Fashion, Wellness"
                        : "e.g. Consulting, SaaS, Legal, Healthcare"
                    }
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                  />
                </div>
              </div>

              {/* Conditional Fields (PRD 17.3) */}
              {businessType === "E-commerce" ? (
                <div className="rounded-2xl border border-[#000000]/20 bg-[#F7F5EF] p-5 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#000000]">
                    E-commerce Storefront Context
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Existing e-commerce platform
                      </label>
                      <select
                        value={ecomPlatform}
                        onChange={(e) => setEcomPlatform(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      >
                        <option value="Shopify">Shopify</option>
                        <option value="Shopify Plus">Shopify Plus</option>
                        <option value="WooCommerce">WooCommerce</option>
                        <option value="No storefront yet">
                          No storefront yet
                        </option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Store URL (if different)
                      </label>
                      <input
                        type="text"
                        value={storeUrl}
                        onChange={(e) => setStoreUrl(e.target.value)}
                        placeholder="store.myshopify.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Product category
                      </label>
                      <input
                        type="text"
                        value={productCategory}
                        onChange={(e) => setProductCategory(e.target.value)}
                        placeholder="Skincare, Apparel, Home..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Approximate product range
                      </label>
                      <select
                        value={productRange}
                        onChange={(e) => setProductRange(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      >
                        <option value="">Select range</option>
                        <option value="1–15 products">1–15 products</option>
                        <option value="16–75 products">16–75 products</option>
                        <option value="76–250 products">76–250 products</option>
                        <option value="250+ products">250+ products</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Main e-commerce bottleneck
                      </label>
                      <input
                        type="text"
                        value={ecomChallenge}
                        onChange={(e) => setEcomChallenge(e.target.value)}
                        placeholder="e.g. Low PDP add-to-cart rate, missing Klaviyo flows, launching new brand"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#000000]/20 bg-[#F7F5EF] p-5 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#000000]">
                    Business Growth Context
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Current website status
                      </label>
                      <select
                        value={bizWebsiteStatus}
                        onChange={(e) => setBizWebsiteStatus(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      >
                        <option value="">Select status</option>
                        <option value="No website yet">No website yet</option>
                        <option value="Needs redesign">Needs redesign</option>
                        <option value="Active WordPress site">
                          Active WordPress site
                        </option>
                        <option value="Other platform">Other platform</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Service / organisation category
                      </label>
                      <input
                        type="text"
                        value={serviceCategory}
                        onChange={(e) => setServiceCategory(e.target.value)}
                        placeholder="Consulting, B2B tech, Professional firm..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Current lead-generation approach
                      </label>
                      <input
                        type="text"
                        value={leadGenApproach}
                        onChange={(e) => setLeadGenApproach(e.target.value)}
                        placeholder="Referrals, Google Ads, SEO, Outbound..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#000000] mb-1">
                        Primary growth bottleneck
                      </label>
                      <input
                        type="text"
                        value={bizMainChallenge}
                        onChange={(e) => setBizMainChallenge(e.target.value)}
                        placeholder="Low enquiry volume, weak landing pages..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#252525]/20 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* STEP 3: MAIN CHALLENGE */}
          {step === 3 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Primary Challenge
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Which objective best represents your main focus right now?
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CHALLENGE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setMainChallenge(opt);
                      setErrors({});
                    }}
                    className={cn(
                      "p-4 rounded-xl border text-left text-sm font-semibold transition-colors cursor-pointer",
                      mainChallenge === opt
                        ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                        : "bg-[#F7F5EF] text-[#252525] border-[#252525]/15 hover:border-[#000000]"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {errors.mainChallenge ? (
                <p className="text-xs text-red-600">{errors.mainChallenge}</p>
              ) : null}
            </div>
          ) : null}

          {/* STEP 4: SERVICES REQUIRED */}
          {step === 4 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Services Required
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Select all capabilities you&apos;d like included or evaluated.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SERVICE_OPTIONS.map((svc) => {
                  const selected = servicesRequested.includes(svc);
                  return (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={cn(
                        "p-3.5 rounded-xl border text-left text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer",
                        selected
                          ? "bg-[#000000] text-[#D5F36A] border-[#000000]"
                          : "bg-[#F7F5EF] text-[#252525] border-[#252525]/15 hover:border-[#000000]"
                      )}
                    >
                      <span>{svc}</span>
                      {selected ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {errors.servicesRequested ? (
                <p className="text-xs text-red-600">
                  {errors.servicesRequested}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* STEP 5: PROJECT DETAILS */}
          {step === 5 ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Project Scope &amp; Expectations
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Help us understand your goals and preferred pacing.
                </p>
              </div>

              <div>
                <label
                  htmlFor="projectDescription"
                  className="block text-sm font-semibold text-[#000000] mb-1.5"
                >
                  Project description *
                </label>
                <textarea
                  id="projectDescription"
                  rows={4}
                  required
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Share context on your current website or store, what is working or stalling, and what you are looking to build..."
                  className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                />
                {errors.projectDescription ? (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.projectDescription}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="desiredOutcome"
                  className="block text-sm font-semibold text-[#000000] mb-1.5"
                >
                  Desired business outcome *
                </label>
                <textarea
                  id="desiredOutcome"
                  rows={2}
                  required
                  value={desiredOutcome}
                  onChange={(e) => setDesiredOutcome(e.target.value)}
                  placeholder="e.g. Launch a cohesive Shopify store with core Klaviyo flows, or increase qualified consultation enquiries..."
                  className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm focus:border-[#000000] focus:outline-none"
                />
                {errors.desiredOutcome ? (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.desiredOutcome}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="budgetRange"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Engagement scope / budget guide
                  </label>
                  <select
                    id="budgetRange"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm bg-white focus:border-[#000000] focus:outline-none"
                  >
                    {budgetOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="preferredTimeline"
                    className="block text-sm font-semibold text-[#000000] mb-1.5"
                  >
                    Preferred timeline
                  </label>
                  <select
                    id="preferredTimeline"
                    value={preferredTimeline}
                    onChange={(e) => setPreferredTimeline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#252525]/25 text-sm bg-white focus:border-[#000000] focus:outline-none"
                  >
                    {timelineOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : null}

          {/* STEP 6: REVIEW & SUBMIT */}
          {step === 6 ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#000000]">
                  Review Your Project Brief
                </h2>
                <p className="text-sm text-[#252525]/70 mt-1">
                  Confirm your details before sending directly to our team at{" "}
                  {notificationEmail}.
                </p>
              </div>

              <div className="rounded-2xl border border-[#252525]/15 bg-[#F7F5EF] p-5 space-y-4 text-sm">
                <div className="flex items-start justify-between gap-4 border-b border-[#252525]/10 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#000000]/60">
                      Contact
                    </p>
                    <p className="font-semibold text-[#000000]">
                      {fullName} ({email}) — {company}
                    </p>
                    {websiteUrl ? (
                      <p className="text-xs text-[#252525]/75">{websiteUrl}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4 border-b border-[#252525]/10 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#000000]/60">
                      Business &amp; Challenge
                    </p>
                    <p className="font-semibold text-[#000000]">
                      {businessType}
                      {industry ? ` • ${industry}` : ""} — {mainChallenge}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4 border-b border-[#252525]/10 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#000000]/60">
                      Selected Services
                    </p>
                    <p className="font-semibold text-[#000000]">
                      {servicesRequested.join(", ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] underline cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase text-[#000000]/60">
                      Scope &amp; Outcome
                    </p>
                    <p className="text-[#252525]/85">{projectDescription}</p>
                    <p className="text-xs text-[#000000]/80 font-medium">
                      Scope: {budgetRange} • Timeline: {preferredTimeline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#000000] underline shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer text-sm text-[#252525]/85">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded accent-[#000000]"
                />
                <span>
                  I consent to Nexora collecting and reviewing these enquiry
                  details in accordance with the{" "}
                  <Link
                    href="/privacy-policy"
                    className="underline font-semibold text-[#000000]"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.privacyConsent ? (
                <p className="text-xs text-red-600">{errors.privacyConsent}</p>
              ) : null}
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>

      {/* Wizard Navigation Controls */}
      <div className="mt-8 pt-6 border-t border-[#252525]/15 flex items-center justify-between gap-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#252525]/25 text-sm font-semibold text-[#000000] hover:border-[#000000] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : (
          <div />
        )}

        {step < 6 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#000000] text-[#D5F36A] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#D5F36A] text-[#000000] border border-[#000000]/20 text-sm font-bold hover:bg-[#000000] hover:text-[#D5F36A] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending Enquiry...</span>
              </>
            ) : (
              <>
                <span>Submit Project Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
