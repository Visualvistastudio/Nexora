import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleAdminMutationError } from "@/lib/api-errors";
import {
  authorizeAdminAction,
  hasConcurrentConflict,
  logBuilderAudit,
} from "@/lib/permissions";
import { resolveStudioDocument } from "@/lib/studio/convert";
import type { StudioDocument, StudioNode } from "@/lib/studio/types";

const quickEditSchema = z.discriminatedUnion("targetType", [
  z.object({
    targetType: z.literal("record"),
    resource: z.string().min(1),
    id: z.string().min(1),
    field: z.string().min(1).max(80),
    value: z.string().max(40000),
    expectedUpdatedAt: z.string().optional(),
    forceOverwrite: z.boolean().optional(),
  }),
  z.object({
    targetType: z.literal("page-node"),
    pageId: z.string().min(1),
    nodeId: z.string().min(1),
    prop: z.string().min(1).max(80),
    value: z.unknown(),
    publish: z.boolean().default(true),
    expectedUpdatedAt: z.string().optional(),
    forceOverwrite: z.boolean().optional(),
  }),
  z.object({
    targetType: z.literal("record-layout-node"),
    contentType: z.string().min(1),
    recordId: z.string().min(1),
    nodeId: z.string().min(1),
    prop: z.string().min(1).max(80),
    value: z.unknown(),
    publish: z.boolean().default(true),
  }),
]);

function updateNodePropInTree(
  nodes: StudioNode[],
  nodeId: string,
  prop: string,
  value: unknown
): { nodes: StudioNode[]; found: boolean } {
  let found = false;
  const next = nodes.map((node) => {
    if (node.id === nodeId) {
      found = true;
      return {
        ...node,
        content: {
          ...(node.content || {}),
          [prop]: value,
        },
      };
    }
    if (node.children?.length) {
      const childRes = updateNodePropInTree(node.children, nodeId, prop, value);
      if (childRes.found) {
        found = true;
        return { ...node, children: childRes.nodes };
      }
    }
    return node;
  });
  return { nodes: next, found };
}

const ALLOWED_RECORD_FIELDS: Record<string, Set<string>> = {
  services: new Set([
    "name",
    "shortDescription",
    "fullDescription",
    "heroHeading",
    "heroDescription",
    "ctaLabel",
    "ctaHref",
    "heroImage",
  ]),
  projects: new Set([
    "name",
    "clientName",
    "industry",
    "platform",
    "shortDescription",
    "overview",
    "challenge",
    "strategy",
    "implementation",
    "coverImage",
    "projectUrl",
  ]),
  solutions: new Set([
    "name",
    "heroHeading",
    "heroSubheading",
    "heroDescription",
    "shortDescription",
    "ctaLabel",
    "ctaHref",
    "heroImage",
  ]),
  testimonials: new Set([
    "customerName",
    "role",
    "company",
    "quoteText",
  ]),
  team: new Set(["name", "jobTitle", "category", "biography", "email", "profileImage"]),
  articles: new Set([
    "title",
    "category",
    "summary",
    "content",
    "coverImage",
    "author",
  ]),
  faqs: new Set(["question", "answer", "category"]),
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = quickEditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid quick-edit payload." },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.targetType === "record") {
      const auth = await authorizeAdminAction("content:edit", {
        entityType: parsed.data.resource,
        entityId: parsed.data.id,
      });
      if (!auth.ok) return auth.response;

      const { resource, id, field, value, expectedUpdatedAt, forceOverwrite } =
        parsed.data;

      if (resource.startsWith("custom:") || !ALLOWED_RECORD_FIELDS[resource]) {
        const typeKey = resource.startsWith("custom:")
          ? resource.slice("custom:".length)
          : resource;
        const entry = await prisma.dynamicContentEntry.findUnique({
          where: { id },
        });
        if (!entry || entry.typeKey !== typeKey) {
          return NextResponse.json({ error: "Entry not found." }, { status: 404 });
        }
        if (
          hasConcurrentConflict(
            expectedUpdatedAt,
            entry.updatedAt,
            forceOverwrite
          )
        ) {
          return NextResponse.json(
            {
              error: "This record was modified elsewhere.",
              conflict: true,
              latestUpdatedAt: entry.updatedAt.toISOString(),
            },
            { status: 409 }
          );
        }

        let dataObj: Record<string, unknown> = {};
        try {
          dataObj = JSON.parse(entry.dataJson || "{}");
        } catch {
          dataObj = {};
        }
        dataObj[field] = value;

        const updated = await prisma.dynamicContentEntry.update({
          where: { id },
          data: {
            ...(field === "title" ? { title: value } : {}),
            ...(field === "summary" || field === "shortDescription"
              ? { summary: value }
              : {}),
            ...(field === "featuredImage" || field === "coverImage"
              ? { featuredImage: value }
              : {}),
            dataJson: JSON.stringify(dataObj),
          },
        });

        await logBuilderAudit({
          actorEmail: auth.session.email,
          actorRole: auth.session.role,
          action: "UPDATE",
          entityType: `CUSTOM_ENTRY:${typeKey}`,
          entityId: id,
          summary: `Quick-edited ${field} on "${updated.title}"`,
        });

        return NextResponse.json({
          record: updated,
          updatedAt: updated.updatedAt.toISOString(),
        });
      }

      if (!ALLOWED_RECORD_FIELDS[resource].has(field)) {
        return NextResponse.json(
          { error: `Field "${field}" is not quick-editable on ${resource}.` },
          { status: 400 }
        );
      }

      let updatedRecord: unknown = null;

      if (resource === "services") {
        const cur = await prisma.service.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.service.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "projects") {
        const cur = await prisma.project.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.project.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "solutions") {
        const cur = await prisma.solution.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.solution.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "testimonials") {
        const cur = await prisma.testimonial.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.testimonial.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "team") {
        const cur = await prisma.teamMember.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.teamMember.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "articles") {
        const cur = await prisma.article.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.article.update({ where: { id }, data: { [field]: value } });
      } else if (resource === "faqs") {
        const cur = await prisma.faqItem.findUnique({ where: { id } });
        if (!cur) return NextResponse.json({ error: "Not found" }, { status: 404 });
        if (hasConcurrentConflict(expectedUpdatedAt, cur.updatedAt, forceOverwrite)) {
          return NextResponse.json({ error: "Concurrent modification detected.", conflict: true, latestRecord: cur }, { status: 409 });
        }
        updatedRecord = await prisma.faqItem.update({ where: { id }, data: { [field]: value } });
      }

      await logBuilderAudit({
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "UPDATE",
        entityType: resource.toUpperCase(),
        entityId: id,
        summary: `Quick-edited "${field}" on ${resource}`,
      });

      return NextResponse.json({ record: updatedRecord });
    }

    if (parsed.data.targetType === "page-node") {
      const auth = await authorizeAdminAction(
        parsed.data.publish ? "page:publish" : "page:edit",
        { entityType: "PAGE", entityId: parsed.data.pageId }
      );
      if (!auth.ok) return auth.response;

      const page = await prisma.cmsPage.findUnique({
        where: { id: parsed.data.pageId },
      });
      if (!page) {
        return NextResponse.json({ error: "Page not found." }, { status: 404 });
      }
      if (
        hasConcurrentConflict(
          parsed.data.expectedUpdatedAt,
          page.updatedAt,
          parsed.data.forceOverwrite
        )
      ) {
        return NextResponse.json(
          { error: "Page was updated in another session.", conflict: true },
          { status: 409 }
        );
      }

      const doc = resolveStudioDocument({
        draftDocumentJson: page.draftDocumentJson,
        publishedDocumentJson: page.publishedDocumentJson,
        elementsJson: page.elementsJson,
        preferPublished: false,
      });

      const updatedTree = updateNodePropInTree(
        doc.root,
        parsed.data.nodeId,
        parsed.data.prop,
        parsed.data.value
      );
      if (!updatedTree.found) {
        return NextResponse.json(
          { error: "Editable Studio element not found on this page." },
          { status: 404 }
        );
      }

      const nextDoc: StudioDocument = { ...doc, root: updatedTree.nodes };
      const json = JSON.stringify(nextDoc);

      const updated = await prisma.cmsPage.update({
        where: { id: page.id },
        data: {
          schemaVersion: 2,
          draftDocumentJson: json,
          ...(parsed.data.publish
            ? {
                publishedDocumentJson: json,
                status: "PUBLISHED",
                publishedAt: new Date(),
              }
            : {}),
          lastEditedBy: auth.session.email,
        },
      });

      await logBuilderAudit({
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: parsed.data.publish ? "PUBLISH" : "UPDATE",
        entityType: "PAGE",
        entityId: page.id,
        summary: `Quick-edited element ${parsed.data.nodeId} (${parsed.data.prop}) on "${page.title}"`,
      });

      return NextResponse.json({
        page: updated,
        updatedAt: updated.updatedAt.toISOString(),
      });
    }

    const auth = await authorizeAdminAction("content:edit", {
      entityType: "RECORD_LAYOUT",
      entityId: `${parsed.data.contentType}:${parsed.data.recordId}`,
    });
    if (!auth.ok) return auth.response;

    const layout = await prisma.contentRecordLayout.findUnique({
      where: {
        contentType_recordId: {
          contentType: parsed.data.contentType,
          recordId: parsed.data.recordId,
        },
      },
    });
    if (!layout) {
      return NextResponse.json(
        { error: "Custom record layout not found." },
        { status: 404 }
      );
    }

    const doc = resolveStudioDocument({
      draftDocumentJson: layout.draftDocumentJson,
      publishedDocumentJson: layout.publishedDocumentJson,
      preferPublished: false,
    });
    const updatedTree = updateNodePropInTree(
      doc.root,
      parsed.data.nodeId,
      parsed.data.prop,
      parsed.data.value
    );
    if (!updatedTree.found) {
      return NextResponse.json({ error: "Element not found in record layout." }, { status: 404 });
    }
    const json = JSON.stringify({ ...doc, root: updatedTree.nodes });
    const updated = await prisma.contentRecordLayout.update({
      where: { id: layout.id },
      data: {
        draftDocumentJson: json,
        ...(parsed.data.publish ? { publishedDocumentJson: json } : {}),
        updatedBy: auth.session.email,
      },
    });

    await logBuilderAudit({
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: parsed.data.publish ? "PUBLISH" : "UPDATE",
      entityType: "RECORD_LAYOUT",
      entityId: layout.id,
      summary: `Quick-edited ${parsed.data.contentType} visual element`,
    });

    return NextResponse.json({ layout: updated });
  } catch (error) {
    console.error("Quick edit error:", error);
    return handleAdminMutationError(error, "Failed to apply quick edit.");
  }
}
