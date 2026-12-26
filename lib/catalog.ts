// Product catalog — the server database (GET /api/products, which includes
// seller products) is the source of truth everywhere: storefront, product
// page, cart, wishlist, sitemap and the assistant. The static PRODUCTS list
// in lib/data.ts is ONLY an offline fallback for when the server cannot be
// reached at all.
import { API_URL } from "./api";
import { CATEGORIES, PRODUCTS, Product } from "./data";

export type Category = (typeof CATEGORIES)[number];
export type CatalogSource = "loading" | "server" | "offline";

export interface Catalog {
  products: Product[];
  categories: Category[];
  source: Exclude<CatalogSource, "loading">;
}

const str = (v: unknown, fallback = "") =>
  typeof v === "string" && v.trim() ? v : fallback;
const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/** Defensive shape-check for one product row coming from the server. */
export function normalizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id) || str(r._id);
  const title = str(r.title);
  if (!id || !title) return null;
  const price = Math.max(0, num(r.price));
  const discount = num(r.discountPrice, 0);
  return {
    id,
    slug: str(r.slug, id),
    title,
    bn: str(r.bn),
    category: str(r.category, "electronics"),
    price,
    // A "discount" that is not actually lower than the price is not one.
    discountPrice: discount > 0 && discount < price ? discount : undefined,
    stock: Math.max(0, Math.trunc(num(r.stock))),
    warrantyMonths: Math.max(0, Math.trunc(num(r.warrantyMonths))),
    rating: Math.min(5, Math.max(0, num(r.rating))),
    emoji: str(r.emoji, "🛍️"),
    image: str(r.image),
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string") : [],
    desc: str(r.desc),
    sellerId: str(r.sellerId, "chahida-official"),
    sellerName: str(r.sellerName, "Chahida Official"),
  };
}

function normalizeCategories(raw: unknown): Category[] {
  if (!Array.isArray(raw)) return CATEGORIES;
  const list = raw.flatMap((c) => {
    if (!c || typeof c !== "object") return [];
    const r = c as Record<string, unknown>;
    const id = str(r.id);
    if (!id) return [];
    return [{ id, name: str(r.name, id), bn: str(r.bn, str(r.name, id)), emoji: str(r.emoji, "🛍️") }];
  });
  return list.length ? list : CATEGORIES;
}

/**
 * Fetch the catalog from the server DB. Returns null when the server is
 * unreachable / errors / sends an unusable payload — callers then use the
 * offline fallback. A reachable server returning an empty list is trusted
 * (empty shop), it is NOT replaced with seed products.
 */
export async function fetchServerCatalog(timeoutMs = 8000): Promise<Catalog | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}/api/products`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data: unknown = await res.json().catch(() => null);
    const rows: unknown = Array.isArray(data)
      ? data
      : (data as { products?: unknown; data?: unknown } | null)?.products ??
        (data as { data?: unknown } | null)?.data;
    if (!Array.isArray(rows)) return null;
    const products = rows.flatMap((row) => {
      const p = normalizeProduct(row);
      return p ? [p] : [];
    });
    // Rows came back but none were usable products: treat as a broken
    // payload, not as an empty shop.
    if (rows.length > 0 && products.length === 0) return null;
    // De-dupe by id (first row wins) so keys/cart lookups stay stable.
    const seen = new Set<string>();
    return {
      products: products.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true))),
      categories: normalizeCategories((data as { categories?: unknown } | null)?.categories),
      source: "server",
    };
  } catch {
    return null; // network error / timeout — server unreachable
  } finally {
    clearTimeout(timer);
  }
}

/** Server catalog when reachable, static PRODUCTS only when offline. */
export async function fetchCatalog(): Promise<Catalog> {
  const server = await fetchServerCatalog();
  return server ?? { products: PRODUCTS, categories: CATEGORIES, source: "offline" };
}
