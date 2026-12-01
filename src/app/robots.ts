import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const disallow = ["/dashboard", "/admin", "/login", "/signup"];
  // Explicitly welcome AI search / answer-engine crawlers
  const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "ClaudeBot", "Claude-SearchBot", "Google-Extended", "Applebot-Extended", "CCBot", "Bingbot"];
  return {
    rules: [{ userAgent: "*", allow: "/", disallow }, ...aiBots.map((userAgent) => ({ userAgent, allow: "/", disallow }))],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
