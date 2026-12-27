"use client";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { fmt, priceOf } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { useStore } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { PageSpinner } from "@/components/spinner";
import { ProductReviews } from "@/components/product-reviews";
export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { add, setCartOpen, catalog, catalogReady } = useStore();
  const { user, ready } = useAuth();
  const router = useRouter();
  // Product details are login-only: send guests to /login and bring them
  // back to this product after login (next= return path).
  useEffect(() => {
    if (ready && !user)
      router.replace(`/login?next=${encodeURIComponent(`/product/${slug}`)}`);
  }, [ready, user, slug, router]);
  if (!ready || !user)
    return <PageSpinner label="Verifying login…" />;
  // DB catalog (seller products included); static list only when offline.
  if (!catalogReady)
    return <PageSpinner label="Loading product…" />;
  const x = catalog.find((p) => p.slug === slug) ?? catalog.find((p) => p.id === slug);
  if (!x)
    return (
      <p className="text-center py-20 text-zinc-400">
        Product not found.{" "}
        <Link href="/" className="text-[#D97706]">
          Back to home
        </Link>
      </p>
    );
  const related = catalog.filter((p) => p.category === x.category && p.id !== x.id);
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-[#E4E4E7] shadow-2xl shadow-violet-200/60">
          {x.image ? (
            <Image src={x.image} alt={x.title} fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center bg-violet-50 text-7xl" aria-label={x.title}>{x.emoji}</div>
          )}
          {x.discountPrice && (
            <span className="absolute left-4 top-4 bg-[#EF4444] text-white text-sm font-extrabold rounded-full px-3 py-1">
              -{Math.round((1 - x.discountPrice / x.price) * 100)}% off
            </span>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-extrabold">{x.title}</h1>
          <p className="text-zinc-400 mt-1">{x.bn}</p>
          <p className="text-xs text-zinc-500 mt-1">Sold by <span className="font-semibold text-zinc-700">{x.sellerName}</span></p>
          <p className="mt-3 text-sm">
            <span className="text-amber-400">★ {x.rating}</span>{" "}
            <span className="text-zinc-500">• Stock: {x.stock}</span>
            {x.warrantyMonths > 0 && (
              <span className="text-[#10B981]">
                {" "}
                • 🛡 {x.warrantyMonths}-month warranty (tracked in Vault)
              </span>
            )}
          </p>
          <p className="text-4xl font-extrabold text-[#D97706] mt-4">
            {fmt(priceOf(x))}
            {x.discountPrice && (
              <span className="text-base text-zinc-500 line-through ml-2">{fmt(x.price)}</span>
            )}
          </p>
          <p className="text-zinc-700 mt-4 leading-relaxed">{x.desc}</p>
          <div className="flex gap-2 mt-3">
            {["Standard", "Premium"].map((v, i) => (
              <span
                key={v}
                className={`rounded-xl border px-3.5 py-2 text-sm ${i === 0 ? "border-[#7C3AED] bg-violet-100/70" : "border-zinc-200"}`}
              >
                {v}
              </span>
            ))}
          </div>
          {user?.role !== "ADMIN" && (
          <div className="flex gap-3 mt-7">
            <button
              onClick={() => add(x.id)}
              className="flex-1 bg-zinc-100 hover:bg-zinc-200 rounded-xl py-3.5 font-bold"
            >
              Add to Cart 🛒
            </button>
            <button
              onClick={() => {
                add(x.id);
                setCartOpen(true);
              }}
              className="flex-1 bg-gradient-to-r from-[#7C3AED] to-[#D97706] text-white rounded-xl py-3.5 font-bold"
            >
              Buy Now →
            </button>
          </div>
          )}
          <p className="text-xs text-zinc-500 mt-4">
            💳 Stripe Card • Cash on Delivery — after payment, your digital memo and
            warranty will be added to Vault.
          </p>
        </div>
      </div>
      <ProductReviews productId={x.id} />
      {related.length > 0 && (
        <>
          <h2 className="text-xl font-extrabold mt-14 mb-4">Related Products</h2>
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
