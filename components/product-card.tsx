"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Product, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";

export function ProductCard({ x }: { x: Product }) {
  const { add } = useStore();
  const off = x.discountPrice ? Math.round((1 - x.discountPrice / x.price) * 100) : 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5 }}
      className="group bg-[#111114] border border-[#27272A] rounded-2xl p-3 sm:p-4 hover:border-[#6366F1]/70 hover:shadow-xl hover:shadow-indigo-950/60 transition-shadow"
    >
      <Link href={`/product/${x.slug}`}>
        <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-zinc-900">
          <Image
            src={x.image}
            alt={x.title}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {off > 0 && (
            <span className="absolute left-2 top-2 bg-[#EF4444] text-white text-[11px] font-extrabold rounded-full px-2 py-0.5">
              -{off}%
            </span>
          )}
          {x.warrantyMonths > 0 && (
            <span className="absolute right-2 top-2 bg-black/70 text-[#10B981] text-[11px] font-bold rounded-full px-2 py-0.5 backdrop-blur">
              🛡 {x.warrantyMonths} মাস
            </span>
          )}
          {x.stock < 20 && (
            <span className="absolute left-2 bottom-2 bg-black/70 text-[#F59E0B] text-[11px] font-bold rounded-full px-2 py-0.5 backdrop-blur">
              মাত্র {x.stock}টি বাকি
            </span>
          )}
        </div>
        <p className="mt-3 font-semibold text-sm leading-snug line-clamp-2">{x.title}</p>
        <p className="text-xs text-zinc-400">{x.bn}</p>
      </Link>
      <div className="flex items-center gap-2 mt-1 text-xs">
        <span className="text-amber-400">★ {x.rating}</span>
        <span className="text-zinc-500">স্টক {x.stock}</span>
      </div>
      <div className="flex items-end justify-between mt-2 gap-2">
        <p className="text-base sm:text-lg font-extrabold text-[#06B6D4]">
          {fmt(priceOf(x))}
          {x.discountPrice && (
            <span className="block sm:inline text-xs text-zinc-500 line-through sm:ml-1.5">
              {fmt(x.price)}
            </span>
          )}
        </p>
        <button
          onClick={() => add(x.id)}
          className="bg-[#6366F1] hover:bg-indigo-500 active:scale-95 transition rounded-xl px-3 sm:px-3.5 py-2 text-sm font-bold shrink-0"
        >
          Add 🛒
        </button>
      </div>
    </motion.div>
  );
}

// Loading placeholder with the same shape as a product card.
export function ProductCardSkeleton() {
  return (
    <div className="bg-[#111114] border border-[#27272A] rounded-2xl p-3 sm:p-4 animate-pulse">
      <div className="aspect-[4/3] rounded-xl bg-zinc-800/80" />
      <div className="mt-3 h-4 rounded bg-zinc-800/80 w-4/5" />
      <div className="mt-2 h-3 rounded bg-zinc-800/60 w-2/5" />
      <div className="mt-4 h-6 rounded bg-zinc-800/80 w-1/2" />
    </div>
  );
}
