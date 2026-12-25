"use client";
import { use } from "react";
import Link from "next/link";
import Image from "next/image";
import { PRODUCTS, fmt, priceOf } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { useStore } from "@/components/store";
export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { add, setCartOpen } = useStore();
  const x = PRODUCTS.find((p) => p.slug === slug);
  if (!x)
    return (
      <p className="text-center py-20 text-zinc-400">
        পণ্য পাওয়া যায়নি।{" "}
        <Link href="/" className="text-[#06B6D4]">
          হোমে ফিরুন
        </Link>
      </p>
    );
  const related = PRODUCTS.filter((p) => p.category === x.category && p.id !== x.id);
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-[#27272A] shadow-2xl shadow-indigo-950/50">
          <Image src={x.image} alt={x.title} fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          {x.discountPrice && (
            <span className="absolute left-4 top-4 bg-[#EF4444] text-white text-sm font-extrabold rounded-full px-3 py-1">
              -{Math.round((1 - x.discountPrice / x.price) * 100)}% ছাড়
            </span>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-extrabold">{x.title}</h1>
          <p className="text-zinc-400 mt-1">{x.bn}</p>
          <p className="mt-3 text-sm">
            <span className="text-amber-400">★ {x.rating}</span>{" "}
            <span className="text-zinc-500">• স্টক {x.stock}টি</span>
            {x.warrantyMonths > 0 && (
              <span className="text-[#10B981]">
                {" "}
                • 🛡 {x.warrantyMonths} মাস ওয়ারেন্টি (Vault-এ ট্র্যাক হবে)
              </span>
            )}
          </p>
          <p className="text-4xl font-extrabold text-[#06B6D4] mt-4">
            {fmt(priceOf(x))}
            {x.discountPrice && (
              <span className="text-base text-zinc-500 line-through ml-2">{fmt(x.price)}</span>
            )}
          </p>
          <p className="text-zinc-300 mt-4 leading-relaxed">{x.desc}</p>
          <div className="flex gap-2 mt-3">
            {["Standard", "Premium"].map((v, i) => (
              <span
                key={v}
                className={`rounded-xl border px-3.5 py-2 text-sm ${i === 0 ? "border-[#6366F1] bg-indigo-950/50" : "border-zinc-800"}`}
              >
                {v}
              </span>
            ))}
          </div>
          <div className="flex gap-3 mt-7">
            <button
              onClick={() => add(x.id)}
              className="flex-1 bg-zinc-800 hover:bg-zinc-700 rounded-xl py-3.5 font-bold"
            >
              Add to Cart 🛒
            </button>
            <button
              onClick={() => {
                add(x.id);
                setCartOpen(true);
              }}
              className="flex-1 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] rounded-xl py-3.5 font-bold"
            >
              Buy Now →
            </button>
          </div>
          <p className="text-xs text-zinc-500 mt-4">
            💳 bKash • Nagad • Rocket • Stripe Card • Cash on Delivery — পেমেন্টের পর ডিজিটাল মেমো ও
            ওয়ারেন্টি Vault-এ যোগ হবে।
          </p>
        </div>
      </div>
      {related.length > 0 && (
        <>
          <h2 className="text-xl font-extrabold mt-14 mb-4">সম্পর্কিত পণ্য</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {related.map((r) => (
              <ProductCard key={r.id} x={r} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
