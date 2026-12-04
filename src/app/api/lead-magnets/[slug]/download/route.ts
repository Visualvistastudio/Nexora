import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseJson } from "@/lib/json";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const resource = await prisma.leadMagnet.findFirst({
    where: { slug, status: "PUBLISHED" },
  });

  if (!resource) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  await prisma.leadMagnet.update({
    where: { id: resource.id },
    data: { downloadCount: { increment: 1 } },
  });

  const sections = parseJson<Array<{ sectionTitle: string; items: string[] }>>(
    resource.checklistItems,
    []
  );

  const markdownLines = [
    `# ${resource.title}`,
    `**Category:** ${resource.category} | **Format:** ${resource.resourceFormat}`,
    `Prepared by Nexora — Digital Growth & Creative Agency (stackcodesign@gmail.com)`,
    "",
    resource.shortDescription,
    "",
    "---",
    "",
    ...sections.flatMap((sec) => [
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
