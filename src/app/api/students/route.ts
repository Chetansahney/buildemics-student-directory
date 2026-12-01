import { getPublicProfiles } from "@/lib/directory";
import { profileUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** Public JSON feed of consented, published profiles (privacy settings applied). */
export async function GET() {
  const rows = await getPublicProfiles();
  const students = rows.map(({ embedding: _e, ...p }) => ({ ...p, url: profileUrl(p.slug), markdown: `${profileUrl(p.slug)}.md` }));
  return Response.json(
    { source: "Buildemics Student Directory", count: students.length, students },
    { headers: { "access-control-allow-origin": "*" } },
  );
}
