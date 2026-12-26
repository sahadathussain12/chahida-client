"use client";
import Link from "next/link";
import { useStore } from "@/components/store";
import { ProductCard } from "@/components/product-card";
import { Spinner } from "@/components/spinner";

// ❤️ Wishlist — heart diye save kora product, browser-e thake (localStorage).
export default function Wishlist() {
  const { ready, wishlist, catalogReady, product } = useStore();
  // Resolve from the DB catalog (seller products included).
  const items = wishlist.flatMap((id) => {
    const x = product(id);
    return x ? [x] : [];
  });
  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Wishlist ❤️ <span className="text-base font-normal text-zinc-500">({items.length} items)</span></h1>
      {!ready || !catalogReady ? (
        <div className="mt-10"><Spinner size="lg" label="Loading wishlist…" /></div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-violet-100">
          <p className="text-5xl">🤍</p>
          <p className="mt-3 font-bold">Your wishlist is empty</p>
          <p className="mt-1 text-sm text-zinc-500">Tap ❤️ on a product card and it will be saved here.</p>
          <Link href="/" className="mt-5 inline-block rounded-full bg-gradient-to-r from-violet-600 to-amber-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/20">
            Start shopping →
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 mt-6">
          {items.map((x) => <ProductCard key={x.id} x={x} />)}
        </section>
      )}
    </div>
  );
}
