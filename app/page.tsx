"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { priceOf } from "@/lib/data";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { useStore } from "@/components/store";
import { AnimatedHero } from "@/components/animated-hero";
import { WhyChahida } from "@/components/why-chahida";
export default function Home() {
  // DB catalog (seller products included); static list only when offline.
  const { catalog, categories, catalogReady, catalogSource } = useStore();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [maxPrice, setMaxPrice] = useState<number | null>(null); // null = no cap
  const [warrantyOnly, setWarrantyOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [discountOnly, setDiscountOnly] = useState(false);
  const clearFilters = () => { setCat("all"); setQ(""); setSort("popular"); setMaxPrice(null); setWarrantyOnly(false); setMinRating(0); setInStockOnly(false); setDiscountOnly(false); };
  const priceCeiling = useMemo(
    () => Math.max(3000, ...catalog.map((x) => Math.ceil(priceOf(x) / 100) * 100)),
    [catalog],
  );
  const effectiveMax = maxPrice ?? priceCeiling;
  const list = useMemo(() => {
    let l = catalog.filter(
      (x) =>
        (cat === "all" || x.category === cat) &&
        priceOf(x) <= effectiveMax &&
        (!warrantyOnly || x.warrantyMonths > 0) &&
        x.rating >= minRating &&
        (!inStockOnly || x.stock > 0) &&
        (!discountOnly || !!x.discountPrice) &&
        (!q || (x.title + " " + x.bn + " " + x.desc + " " + x.category + " " + x.sellerName + " " + x.tags.join(" ")).toLowerCase().includes(q.trim().toLowerCase())),
    );
    if (sort === "low") l = [...l].sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "high") l = [...l].sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === "rating") l = [...l].sort((a, b) => b.rating - a.rating);
    return l;
  }, [catalog, cat, q, sort, effectiveMax, warrantyOnly, minRating, inStockOnly, discountOnly]);
  return (
    <div className="max-w-7xl mx-auto px-4">
      <AnimatedHero q={q} setQ={setQ} />
      <section id="categories" className="grid grid-cols-4 lg:grid-cols-9 gap-2.5 scroll-mt-20">
        <button
          onClick={() => setCat("all")}
          className={`rounded-2xl border p-3 text-center ${cat === "all" ? "border-[#7C3AED] bg-violet-100/70" : "border-[#E4E4E7] bg-[#FFFFFF]"}`}
        >
          <span className="text-2xl block">✨</span>
          <span className="text-[11px] font-semibold">All</span>
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={`rounded-2xl border p-3 text-center ${cat === c.id ? "border-[#7C3AED] bg-violet-100/70" : "border-[#E4E4E7] bg-[#FFFFFF]"}`}
          >
            <span className="text-2xl block">{c.emoji}</span>
            <span className="text-[11px] font-semibold leading-tight block mt-1">{c.bn}</span>
          </button>
        ))}
      </section>
      <section className="flex flex-wrap items-center gap-3 mt-8 text-sm">
        <h2 className="text-xl font-extrabold mr-auto">
          {cat === "all" ? "All Products" : categories.find((c) => c.id === cat)?.name}{" "}
          <span className="text-zinc-500 text-sm font-normal">({list.length} items)</span>
        </h2>
        <label className="text-zinc-400">
          Max price ৳{effectiveMax}
          <input
            type="range"
            min={300}
            max={priceCeiling}
            step={100}
            value={effectiveMax}
            onChange={(e) => setMaxPrice(+e.target.value)}
            className="ml-2 accent-[#7C3AED]"
          />
        </label>
        <label className="flex items-center gap-1.5 text-zinc-700">
          <input
            type="checkbox"
            checked={warrantyOnly}
            onChange={(e) => setWarrantyOnly(e.target.checked)}
            className="accent-[#10B981]"
          />{" "}
          With warranty
        </label>
        <select value={minRating} onChange={(e) => setMinRating(+e.target.value)} className="bg-[#FFFFFF] border border-zinc-200 rounded-xl px-3 py-2" aria-label="Minimum rating">
          <option value={0}>All ratings</option>
          <option value={4}>★ 4+</option>
          <option value={4.5}>★ 4.5+</option>
        </select>
        <label className="flex items-center gap-1.5 text-zinc-700">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-[#7C3AED]" /> In stock
        </label>
        <label className="flex items-center gap-1.5 text-zinc-700">
          <input type="checkbox" checked={discountOnly} onChange={(e) => setDiscountOnly(e.target.checked)} className="accent-[#EF4444]" /> On sale
        </label>
        <button onClick={clearFilters} className="rounded-xl bg-violet-50 px-3 py-2 font-semibold text-violet-700 ring-1 ring-violet-200 transition hover:bg-violet-100 active:scale-95">Clear filters</button>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-[#FFFFFF] border border-zinc-200 rounded-xl px-3 py-2"
        >
          <option value="popular">Popular</option>
          <option value="low">Price: Low → High</option>
          <option value="high">Price: High → Low</option>
          <option value="rating">Rating</option>
        </select>
      </section>
      {catalogReady && catalogSource === "offline" && (
        <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          ⚠️ Server unreachable — showing the offline catalog. Prices/stock may differ, and ordering needs the server.
        </p>
      )}
      {!catalogReady ? (
        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 mt-5" aria-label="Loading products">
          {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </section>
      ) : list.length === 0 ? (
        <p className="text-center text-zinc-400 py-16">
          {catalog.length === 0 ? (
            "No products yet. Please check back soon, or ask the AI assistant 🤖"
          ) : (
            <>No products matched. <button onClick={clearFilters} className="font-bold text-violet-700 underline">Clear the filters</button> and try again, or ask the AI assistant 🤖</>
          )}
        </p>
      ) : (
        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 mt-5">
          {list.map((x) => (
            <ProductCard key={x.id} x={x} />
          ))}
        </section>
      )}
      <WhyChahida />
    </div>
  );
}
