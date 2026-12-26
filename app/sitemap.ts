import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/data";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/assistant", "/login", "/register"].map((p) => ({ url: `${SITE}${p}`, lastModified: new Date() }));
  const products = PRODUCTS.map((p) => ({ url: `${SITE}/product/${p.slug}`, lastModified: new Date() }));
  return [...pages, ...products];
}
