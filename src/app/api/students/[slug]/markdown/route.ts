import { getPublicProfile } from "@/lib/directory";
import { profileMarkdown } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const p = await getPublicProfile(slug);
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(profileMarkdown(p), {
    headers: { "content-type": "text/markdown; charset=utf-8", "x-robots-tag": "noindex" },
  });
}
