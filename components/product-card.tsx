"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Product, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";
import { useAuth } from "./auth-provider";
import { FiHeart } from "react-icons/fi";

export function ProductCard({ x }: { x: Product }) {
  const { add, toggleWish, isWished } = useStore();
  const { user } = useAuth();
  const wished = isWished(x.id);
  const off = x.discountPrice ? Math.round((1 - x.discountPrice / x.price) * 100) : 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5 }}
      className="group bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-3 sm:p-4 hover:border-[#7C3AED]/70 hover:shadow-xl hover:shadow-indigo-950/60 transition-shadow"
    >
      <Link href={`/product/${x.slug}`}>
        <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-white">
          {x.image ? (
            <Image
              src={x.image}
              alt={x.title}
              fill
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-violet-50 text-5xl" aria-label={x.title}>{x.emoji}</div>
          )}
          {off > 0 && (
            <span className="absolute left-2 top-2 bg-[#EF4444] text-white text-[11px] font-extrabold rounded-full px-2 py-0.5">
              -{off}%
            </span>
          )}
          <button
            onClick={(e) => { e.preventDefault(); toggleWish(x.id); }}
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
            className={`absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full shadow backdrop-blur transition active:scale-90 ${wished ? "bg-red-500 text-white" : "bg-white/90 text-zinc-600 hover:text-red-500"}`}
          >
            <FiHeart size={15} fill={wished ? "currentColor" : "none"} />
          </button>
          {x.warrantyMonths > 0 && (
            <span className="absolute right-2 top-2 bg-black/70 text-[#10B981] text-[11px] font-bold rounded-full px-2 py-0.5 backdrop-blur">
              🛡 {x.warrantyMonths} months
            </span>
          )}
          {x.stock < 20 && (
            <span className="absolute left-2 bottom-2 bg-black/70 text-[#F59E0B] text-[11px] font-bold rounded-full px-2 py-0.5 backdrop-blur">
              Only {x.stock} left
            </span>
          )}
        </div>
        <p className="mt-3 font-semibold text-sm leading-snug line-clamp-2">{x.title}</p>
        <p className="text-xs text-zinc-400">{x.bn}</p>
        {x.sellerId !== "chahida-official" && (
          <p className="text-[11px] text-zinc-500">Sold by {x.sellerName}</p>
        )}
      </Link>
      <div className="flex items-center gap-2 mt-1 text-xs">
        <span className="text-amber-400">★ {x.rating}</span>
        <span className="text-zinc-500">Stock {x.stock}</span>
      </div>
      <div className="flex items-end justify-between mt-2 gap-2">
        <p className="text-base sm:text-lg font-extrabold text-[#D97706]">
          {fmt(priceOf(x))}
          {x.discountPrice && (
            <span className="block sm:inline text-xs text-zinc-500 line-through sm:ml-1.5">
              {fmt(x.price)}
            </span>
          )}
        </p>
        {user?.role !== "ADMIN" && (
        <button
          onClick={() => add(x.id)}
          className="bg-[#7C3AED] text-white hover:bg-indigo-500 active:scale-95 transition rounded-xl px-3 sm:px-3.5 py-2 text-sm font-bold shrink-0"
        >
          Add 🛒
        </button>
        )}
      </div>
    </motion.div>
  );
}

// Loading placeholder with the same shape as a product card.
export function ProductCardSkeleton() {
  return (
    <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-3 sm:p-4 animate-pulse">
      <div className="aspect-[4/3] rounded-xl bg-white/80" />
      <div className="mt-3 h-4 rounded bg-white/80 w-4/5" />
      <div className="mt-2 h-3 rounded bg-zinc-100/70 w-2/5" />
      <div className="mt-4 h-6 rounded bg-white/80 w-1/2" />
    </div>
  );
}
