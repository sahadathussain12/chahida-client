"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { FiCpu, FiShield, FiTruck, FiCreditCard, FiArrowRight } from "react-icons/fi";
import { useStore } from "./store";

// "Why Chahida" — the four things that make this shop different, shown with
// real catalog numbers (no invented stats or testimonials).
const FEATURES = [
  {
    icon: FiCpu,
    color: "#7C3AED",
    bg: "bg-violet-100",
    title: "AI Assistant — বাংলায় কথা বলুন",
    body: "Gift, budget বা product নিয়ে দ্বিধা? Chahida Sahay বাংলায় শুনে সঠিক product খুঁজে দেয়, voice call-এর মতো করেও কথা বলা যায়।",
    href: "/assistant",
    cta: "AI-এর সাথে কথা বলুন",
  },
  {
    icon: FiShield,
    color: "#10B981",
    bg: "bg-emerald-100",
    title: "Digital Warranty Vault",
    body: "কাগজের memo হারানোর ভয় নেই। প্রতিটি order-এর warranty memo আর countdown আপনার vault-এ নিরাপদে থাকে।",
    href: "/dashboard/vault",
    cta: "আমার Vault দেখুন",
  },
  {
    icon: FiTruck,
    color: "#06B6D4",
    bg: "bg-cyan-100",
    title: "সারা দেশে Fast Delivery",
    body: "Dhaka, Chattogram, Sylhet–Moulvibazar সহ সব জেলায় delivery। বড় order-এ delivery charge একদম free।",
    href: "/orders",
    cta: "Order track করুন",
  },
  {
    icon: FiCreditCard,
    color: "#F59E0B",
    bg: "bg-amber-100",
    title: "bKash • Nagad • Rocket • COD",
    body: "যেভাবে সুবিধা সেভাবেই payment — mobile banking, card, অথবা পণ্য হাতে পেয়ে Cash on Delivery।",
    href: "/checkout",
    cta: "Checkout দেখুন",
  },
];

export function WhyChahida() {
  const { catalog, categories } = useStore();
  const stats = [
    { value: `${categories.length}`, label: "Categories", bn: "সব ধরনের পণ্য" },
    { value: `${catalog.length}+`, label: "Products", bn: "প্রতিদিনের প্রয়োজন" },
    {
      value: `${catalog.filter((p) => p.warrantyMonths > 0).length}`,
      label: "Warranty products",
      bn: "vault-এ memo সহ",
    },
    { value: "24/7", label: "AI Assistant", bn: "বাংলায় সাহায্য" },
  ];
  return (
    <section className="mt-14 mb-4" aria-label="Why Chahida">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <span className="inline-block rounded-full bg-violet-100 px-3.5 py-1 text-xs font-bold text-violet-700">
          ✨ কেন চাহিদা?
        </span>
        <h2 className="mt-3 text-2xl md:text-3xl font-extrabold tracking-tight">
          Why Chahida? <span className="text-[#7C3AED]">শুধু দোকান নয়, স্মার্ট সঙ্গী</span>
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-500">
          AI assistant, digital warranty vault আর সহজ payment — প্রতিদিনের কেনাকাটা এখন
          এক ঠিকানায়, ঝামেলা ছাড়া।
        </p>
      </motion.div>

      <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map((f, i) => (
          <motion.article
            key={f.title}
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: i * 0.1 }}
            whileHover={{ y: -6 }}
            className="group rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-sm transition-shadow hover:shadow-lg"
          >
            <motion.span
              className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${f.bg}`}
              whileHover={{ rotate: -8, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
            >
              <f.icon size={22} style={{ color: f.color }} />
            </motion.span>
            <h3 className="mt-4 font-extrabold leading-snug">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{f.body}</p>
            <Link
              href={f.href}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold transition-all group-hover:gap-2.5"
              style={{ color: f.color }}
            >
              {f.cta} <FiArrowRight size={15} />
            </Link>
          </motion.article>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5 }}
        className="mt-3.5 grid grid-cols-2 gap-3.5 rounded-3xl bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#06B6D4] p-6 text-white md:grid-cols-4"
      >
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.15 + i * 0.1 }}
            className="text-center"
          >
            <p className="text-3xl font-extrabold tracking-tight">{s.value}</p>
            <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-white/85">
              {s.label}
            </p>
            <p className="text-xs text-white/70">{s.bn}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
