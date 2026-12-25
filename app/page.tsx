"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { PRODUCTS, CATEGORIES, priceOf } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { AnimatedHero } from "@/components/animated-hero";
export default function Home() {
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("popular");
  const [maxPrice, setMaxPrice] = useState(3000);
  const [warrantyOnly, setWarrantyOnly] = useState(false);
  const list = useMemo(() => {
    let l = PRODUCTS.filter(
      (x) =>
        (cat === "all" || x.category === cat) &&
        priceOf(x) <= maxPrice &&
        (!warrantyOnly || x.warrantyMonths > 0) &&
        (!q || (x.title + x.bn + x.tags.join(" ")).toLowerCase().includes(q.toLowerCase())),
    );
    if (sort === "low") l = [...l].sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "high") l = [...l].sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === "rating") l = [...l].sort((a, b) => b.rating - a.rating);
    return l;
  }, [cat, q, sort, maxPrice, warrantyOnly]);
  return (
    <div className="max-w-7xl mx-auto px-4">
      <AnimatedHero q={q} setQ={setQ} />
      <section id="categories" className="grid grid-cols-4 lg:grid-cols-9 gap-2.5 scroll-mt-20">
        <button
          onClick={() => setCat("all")}
          className={`rounded-2xl border p-3 text-center ${cat === "all" ? "border-[#6366F1] bg-indigo-950/50" : "border-[#27272A] bg-[#111114]"}`}
        >
          <span className="text-2xl block">✨</span>
          <span className="text-[11px] font-semibold">সব</span>
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={`rounded-2xl border p-3 text-center ${cat === c.id ? "border-[#6366F1] bg-indigo-950/50" : "border-[#27272A] bg-[#111114]"}`}
          >
            <span className="text-2xl block">{c.emoji}</span>
            <span className="text-[11px] font-semibold leading-tight block mt-1">{c.bn}</span>
          </button>
        ))}
      </section>
      <section className="flex flex-wrap items-center gap-3 mt-8 text-sm">
        <h2 className="text-xl font-extrabold mr-auto">
          {cat === "all" ? "সব পণ্য" : CATEGORIES.find((c) => c.id === cat)?.name}{" "}
          <span className="text-zinc-500 text-sm font-normal">({list.length}টি)</span>
        </h2>
        <label className="text-zinc-400">
          সর্বোচ্চ দাম ৳{maxPrice}
          <input
            type="range"
            min={300}
            max={3000}
            step={100}
            value={maxPrice}
            onChange={(e) => setMaxPrice(+e.target.value)}
            className="ml-2 accent-[#6366F1]"
          />
        </label>
        <label className="flex items-center gap-1.5 text-zinc-300">
          <input
            type="checkbox"
            checked={warrantyOnly}
            onChange={(e) => setWarrantyOnly(e.target.checked)}
            className="accent-[#10B981]"
          />{" "}
          ওয়ারেন্টিসহ
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-[#111114] border border-zinc-800 rounded-xl px-3 py-2"
        >
          <option value="popular">জনপ্রিয়</option>
          <option value="low">দাম: কম → বেশি</option>
          <option value="high">দাম: বেশি → কম</option>
          <option value="rating">রেটিং</option>
        </select>
      </section>
      {list.length === 0 ? (
        <p className="text-center text-zinc-400 py-16">
          কোনো পণ্য মিলল না। ফিল্টার বদলে দেখুন, বা AI সহায়কে জিজ্ঞেস করুন 🤖
        </p>
      ) : (
        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 mt-5">
          {list.map((x) => (
            <ProductCard key={x.id} x={x} />
          ))}
        </section>
      )}
    </div>
  );
}
