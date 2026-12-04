import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enquirySubmissionSchema } from "@/lib/validation";
import { sendEnquiryNotification } from "@/lib/email";
import { getSiteSettings } from "@/lib/cms";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = enquirySubmissionSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        {
          error: "Please review the highlighted fields and try again.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Anti-duplicate guard: reject identical submissions within 2 minutes
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const duplicate = await prisma.enquiry.findFirst({
      where: {
        email: data.email.toLowerCase(),
        projectDescription: data.projectDescription,
        createdAt: { gte: twoMinutesAgo },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          error:
            "This enquiry was just submitted. Please check your confirmation reference or wait a couple of minutes before submitting again.",
          referenceCode: duplicate.referenceCode,
        },
        { status: 409 }
      );
    }

    const settings = await getSiteSettings();
    const referenceCode = `NX-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const enquiry = await prisma.enquiry.create({
      data: {
        referenceCode,
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        company: data.company,
        websiteUrl: data.websiteUrl,
        phone: data.phone,
        businessType: data.businessType,
        businessStage: data.businessStage,
        industry: data.industry,
        mainChallenge: data.mainChallenge,
        servicesRequested: JSON.stringify(data.servicesRequested),
        conditionalDetails: JSON.stringify(data.conditionalDetails),
        projectDescription: data.projectDescription,
        desiredOutcome: data.desiredOutcome,
        budgetRange: data.budgetRange,
        preferredTimeline: data.preferredTimeline,
        privacyConsent: true,
        acquisitionSource: data.acquisitionSource,
        utmParams: JSON.stringify(data.utmParams),
        status: "NEW",
        emailDeliveryStatus: "PENDING",
      },
    });

    const destinationEmail =
      settings.notificationEmail ||
      process.env.ENQUIRY_NOTIFICATION_EMAIL ||
      "stackcodesign@gmail.com";

    const emailResult = await sendEnquiryNotification({
      referenceCode: enquiry.referenceCode,
      fullName: data.fullName,
      email: data.email,
      company: data.company,
      websiteUrl: data.websiteUrl,
      phone: data.phone,
      businessType: data.businessType,
      businessStage: data.businessStage,
      industry: data.industry,
      mainChallenge: data.mainChallenge,
      servicesRequested: data.servicesRequested,
      conditionalDetails: data.conditionalDetails,
      projectDescription: data.projectDescription,
      desiredOutcome: data.desiredOutcome,
      budgetRange: data.budgetRange,
      preferredTimeline: data.preferredTimeline,
      recipientEmail: destinationEmail,
    });

    await prisma.enquiry.update({
      where: { id: enquiry.id },
      data: {
        emailDeliveryStatus: emailResult.status,
        emailDeliveryDetail: emailResult.detail,
      },
    });

    return NextResponse.json(
      {
        success: true,
        referenceCode: enquiry.referenceCode,
        destinationEmail,
        emailDeliveryStatus: emailResult.status,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Enquiry API error:", error);
    return NextResponse.json(
      {
        error:
          "We could not complete your enquiry submission right now. Please try again or email stackcodesign@gmail.com directly.",
      },
      { status: 500 }
    );
  }
}
