import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/data";
import { fetchServerCatalog } from "@/lib/catalog";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";

// Re-check the DB catalog periodically so new seller products get indexed.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/assistant", "/login", "/register"].map((p) => ({
    url: `${SITE}${p}`,
    lastModified: new Date(),
  }));
  // DB products (seller products included); static list only when the
  // server cannot be reached at generation time.
  const catalog = await fetchServerCatalog(5000);
  const source = catalog?.products ?? PRODUCTS;
  const seen = new Set<string>();
  const products = source.flatMap((p) => {
    if (!p.slug || seen.has(p.slug)) return [];
    seen.add(p.slug);
    return [{ url: `${SITE}/product/${p.slug}`, lastModified: new Date() }];
  });
  return [...pages, ...products];
}
