import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseJson } from "@/lib/json";
import { DEFAULT_LEAD_MAGNETS } from "@/lib/default-data";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let resource: {
    id: string;
    title: string;
    slug: string;
    category: string;
    resourceFormat: string;
    shortDescription: string;
    sections: Array<{ sectionTitle: string; items: string[] }>;
  } | null = null;

  if (process.env.DATABASE_URL) {
    try {
      const dbRow = await prisma.leadMagnet.findFirst({
        where: { slug, status: "PUBLISHED" },
      });
      if (dbRow) {
        await prisma.leadMagnet
          .update({
            where: { id: dbRow.id },
            data: { downloadCount: { increment: 1 } },
          })
          .catch(() => undefined);

        resource = {
          id: dbRow.id,
          title: dbRow.title,
          slug: dbRow.slug,
          category: dbRow.category,
          resourceFormat: dbRow.resourceFormat,
          shortDescription: dbRow.shortDescription,
          sections: parseJson<Array<{ sectionTitle: string; items: string[] }>>(
            dbRow.checklistItems,
            []
          ),
        };
      }
    } catch {
      resource = null;
    }
  }

  if (!resource) {
    const def = DEFAULT_LEAD_MAGNETS.find((lm) => lm.slug === slug);
    if (def) {
      resource = {
        id: def.id,
        title: def.title,
        slug: def.slug,
        category: def.category,
        resourceFormat: def.resourceFormat,
        shortDescription: def.shortDescription,
        sections: def.checklistItems,
      };
    }
  }

  if (!resource) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  const markdownLines = [
    `# ${resource.title}`,
    `**Category:** ${resource.category} | **Format:** ${resource.resourceFormat}`,
    `Prepared by Nexora — Digital Growth & Creative Agency (stackcodesign@gmail.com)`,
    "",
    resource.shortDescription,
    "",
    "---",
    "",
    ...resource.sections.flatMap((sec) => [
      `## ${sec.sectionTitle}`,
      "",
      ...sec.items.map((item) => `- [ ] ${item}`),
      "",
    ]),
    "---",
    "Need tailored help implementing this framework? Start a project at /start-a-project or email stackcodesign@gmail.com.",
  ];

  return new NextResponse(markdownLines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${resource.slug}.md"`,
    },
  });
}
