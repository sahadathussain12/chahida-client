"use client";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
// Animated banner hero (own content): product orbs grow/float in around the
// headline, parallax on scroll, category marquee — dark indigo/cyan theme.
const ORBS = [
  { e: "🎧", img: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&q=80&auto=format&fit=crop", label: "Earbuds ৳1,490", x: "4%", y: "12%", d: 0.1, s: 84 },
  { e: "🍯", img: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=300&q=80&auto=format&fit=crop", label: "Pure Honey", x: "86%", y: "8%", d: 0.25, s: 76 },
  { e: "☂️", img: "https://images.unsplash.com/photo-1501999635878-71cb5379c2d8?w=300&q=80&auto=format&fit=crop", label: "Umbrella ৳520", x: "10%", y: "62%", d: 0.4, s: 72 },
  { e: "⌚", img: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=300&q=80&auto=format&fit=crop", label: "Smartwatch", x: "84%", y: "58%", d: 0.55, s: 88 },
  { e: "🍵", img: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=300&q=80&auto=format&fit=crop", label: "Sylhet Tea", x: "22%", y: "4%", d: 0.7, s: 62 },
  { e: "🔋", img: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=300&q=80&auto=format&fit=crop", label: "Power Bank", x: "70%", y: "78%", d: 0.85, s: 66 },
  { e: "👶", img: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=300&q=80&auto=format&fit=crop", label: "Baby Care", x: "30%", y: "80%", d: 1.0, s: 60 },
  { e: "🌀", img: "https://images.unsplash.com/photo-1565151443833-29bf2ba5dd8d?w=300&q=80&auto=format&fit=crop", label: "Mini Fan", x: "66%", y: "2%", d: 1.15, s: 58 },
];
const WORDS = ["Your daily", "needs,", "one", "address."];
export function AnimatedHero({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const ySlow = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const yFast = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);
  return (
    <section
      ref={ref}
      className="relative overflow-hidden rounded-b-[2.5rem] border-b border-[#E4E4E7] -mx-4 px-4"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#EDE9FE_0%,#F8F7FC_55%)]" />
      <motion.div
        style={{ y: ySlow }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full border border-indigo-500/20"
      />
      <motion.div
        style={{ y: yFast }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full border border-cyan-500/20"
      />
      {ORBS.map((o, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0, opacity: 0, y: 40 }}
          animate={{ scale: 1, opacity: 1, y: [0, -12, 0] }}
          transition={{
            scale: { delay: o.d * 0.45, type: "spring", stiffness: 90, damping: 12 },
            opacity: { delay: o.d * 0.45 },
            y: {
              delay: o.d * 0.45 + 0.6,
              duration: 3.4 + i * 0.3,
              repeat: Infinity,
              ease: "easeInOut",
            },
          }}
          className="absolute hidden sm:flex flex-col items-center z-10"
          style={{ left: o.x, top: o.y }}
        >
          <div
            className="relative rounded-full overflow-hidden bg-[#FFFFFF]/90 border-2 border-[#E4E4E7] shadow-2xl shadow-indigo-950/60 flex items-center justify-center"
            style={{ width: o.s, height: o.s, fontSize: o.s * 0.48 }}
          >
            <Image src={o.img} alt={o.label} fill sizes="96px" className="object-cover" />
          </div>
          <span className="mt-1.5 text-[10px] font-semibold bg-white/90 border border-zinc-200 rounded-full px-2 py-0.5 whitespace-nowrap">
            {o.label}
          </span>
        </motion.div>
      ))}
      <motion.div style={{ opacity: fade }} className="relative z-20 py-16 md:py-24 text-center">
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[#D97706] font-bold text-xs md:text-sm tracking-widest"
        >
          SMART E-COMMERCE + AI AGENT + AUTOMATION
        </motion.p>
        <h1 className="text-4xl md:text-6xl font-extrabold mt-4 leading-tight flex flex-wrap justify-center gap-x-3">
          {WORDS.map((w, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 34, rotate: -3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.05 + i * 0.08, type: "spring", stiffness: 80, damping: 13 }}
              className={
                w === "needs,"
                  ? "text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-[#D97706]"
                  : ""
              }
            >
              {w}
            </motion.span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
          className="text-zinc-400 mt-4 max-w-2xl mx-auto px-2"
        >
          From electronics to groceries, fashion to baby care — order with bKash, Nagad, Rocket,
          Card or Cash on Delivery. The AI assistant will suggest options within your budget.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="mt-7 max-w-2xl mx-auto flex bg-[#FFFFFF]/95 border border-[#E4E4E7] focus-within:border-[#7C3AED] rounded-2xl p-1.5 shadow-2xl"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="🔎 Smart search: umbrella for the office in the rain, budget 2500…"
            className="flex-1 bg-transparent px-3 outline-none text-sm min-w-0"
          />
          <Link
            href="/assistant"
            className="bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-xl px-4 py-2.5 font-bold text-sm whitespace-nowrap"
          >
            Search with AI
          </Link>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex flex-wrap justify-center gap-2 mt-5 text-xs px-2"
        >
          {[
            "💳 bKash / Nagad / Rocket",
            "🛡 Digital Warranty Vault",
            "🤖 AI Shopping Assistant",
            "⚡ n8n Order Automation",
            "🚚 Nationwide delivery",
          ].map((s) => (
            <span
              key={s}
              className="bg-white/90 border border-zinc-200 rounded-full px-3 py-1.5"
            >
              {s}
            </span>
          ))}
        </motion.div>
      </motion.div>
      <div className="relative z-20 border-t border-zinc-200 py-2.5 overflow-hidden">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
          className="flex gap-8 whitespace-nowrap text-sm text-zinc-400 w-max"
        >
          {[...Array(2)].flatMap((_, k) =>
            [
              "🎧 Electronics",
              "🏠 Home & Kitchen",
              "🛒 Daily Essentials",
              "👕 Fashion",
              "🧴 Health & Care",
              "📚 Stationery",
              "👶 Baby Care",
              "🍯 Local & Seasonal",
            ].map((c) => <span key={k + c}>{c}</span>),
          )}
        </motion.div>
      </div>
    </section>
  );
}
