import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

/**
 * Private or transactional areas: admin, APIs, payment and booking funnel.
 * `/*` covers every locale prefix (/pt-br/…, /en/…).
 */
const PRIVATE_PATHS = [
  "/api/",
  "/*/super-admin",
  "/*/checkout",
  "/*/book",
];

/**
 * Search engines and AI crawlers explicitly allowed to index the public site.
 * Listed by name so the policy is visible and stays allowed even if the
 * wildcard rule changes later.
 */
const ALLOWED_BOTS = [
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL || SITE;
  return {
    rules: [
      ...ALLOWED_BOTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
