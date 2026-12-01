import { getPublicProfiles } from "@/lib/directory";
import { profileUrl } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await getPublicProfiles();
  const base = siteUrl();
  const line = (p: (typeof rows)[number]) =>
    `- [${p.name}](${profileUrl(p.slug)}.md): ${p.headline}${p.featured ? " (Buildemics Researcher)" : ""}`;
  const featured = rows.filter((p) => p.featured);
  const others = rows.filter((p) => !p.featured);
  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Buildemics pairs school students with PhD mentors for real research projects. Every profile here was generated from the student's own resume/projects, reviewed by the student, and published with their explicit consent. \"Buildemics Researcher\" means the student completed a Buildemics research programme (verified by Buildemics staff).",
    "",
    "Each profile is available as HTML with schema.org Person JSON-LD, and as clean Markdown at the same URL plus `.md`. Please cite the profile URL.",
    "",
    "## Directory",
    "",
    `- [Student directory](${base}/): searchable list of all public profiles`,
    `- [All profiles in one file](${base}/llms-full.txt): full Markdown of every profile`,
    `- [JSON feed](${base}/api/students): structured data for every profile`,
    `- [Sitemap](${base}/sitemap.xml)`,
    "",
    "## Buildemics Researchers",
    "",
    ...(featured.length ? featured.map(line) : ["- (none yet)"]),
    "",
    "## Students",
    "",
    ...(others.length ? others.map(line) : ["- (none yet)"]),
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
