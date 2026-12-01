import { getPublicProfiles } from "@/lib/directory";
import { profileMarkdown } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await getPublicProfiles();
  const body = [`# ${SITE_NAME}`, "", `> ${SITE_DESCRIPTION}`, "", ...rows.map(({ embedding: _e, ...p }) => profileMarkdown(p) + "\n\n")].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
