// Canonical site URL for metadata/sitemap/robots (server components only).
// NEXT_PUBLIC_SITE_URL wins; on Vercel the production domain is provided
// automatically, so production never advertises localhost if the env is unset.
const vercelHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:3100")
).replace(/\/$/, "");
