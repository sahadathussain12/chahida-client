"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Product, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";
export function ProductCard({ x }: { x: Product }) {
  const { add } = useStore();
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-[#111114] border border-[#27272A] rounded-2xl p-4 hover:border-[#6366F1]/60 transition"
    >
      <Link href={`/product/${x.slug}`}>
        <div className="h-32 rounded-xl bg-gradient-to-br from-indigo-950 via-zinc-900 to-cyan-950 flex items-center justify-center text-6xl">
          {x.emoji}
        </div>
        <p className="mt-3 font-semibold text-sm leading-snug">{x.title}</p>
        <p className="text-xs text-zinc-400">{x.bn}</p>
      </Link>
      <div className="flex items-center gap-2 mt-1 text-xs">
        <span className="text-amber-400">★ {x.rating}</span>
        {x.warrantyMonths > 0 && (
          <span className="text-[#10B981] bg-emerald-950 rounded-full px-2 py-0.5">
            🛡 {x.warrantyMonths} মাস ওয়ারেন্টি
          </span>
        )}
        <span className={x.stock < 20 ? "text-[#F59E0B]" : "text-zinc-500"}>স্টক {x.stock}</span>
      </div>
      <div className="flex items-end justify-between mt-2">
        <p className="text-lg font-extrabold text-[#06B6D4]">
          {fmt(priceOf(x))}
          {x.discountPrice && (
            <span className="text-xs text-zinc-500 line-through ml-1.5">{fmt(x.price)}</span>
          )}
        </p>
        <button
          onClick={() => add(x.id)}
          className="bg-[#6366F1] hover:bg-indigo-500 rounded-xl px-3.5 py-2 text-sm font-bold"
        >
          Add 🛒
        </button>
      </div>
    </motion.div>
  );
}
