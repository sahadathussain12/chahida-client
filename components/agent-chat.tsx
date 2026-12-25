"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import Link from "next/link";
import { agentReply, QUICK_CHIPS } from "@/lib/agent";
import { PRODUCTS, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";
import { FiSend, FiX } from "react-icons/fi";
type Msg = { from: "user" | "bot"; text: string; products?: string[] };
export function AgentChat({ full = false }: { full?: boolean }) {
  const { orders, add } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: "bot",
      text: "আসসালামু আলাইকুম! আমি চাহিদা সহায় 🤖 পণ্য খোঁজা, বাজেট সাজেশন, অর্ডার বা ওয়ারেন্টি চেক — যেকোনো কিছু জিজ্ঞেস করুন।",
    },
  ]);
  const [input, setInput] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const send = (text: string) => {
    if (!text.trim()) return;
    const r = agentReply(text, orders);
    setMsgs((m) => [
      ...m,
      { from: "user", text },
      { from: "bot", text: r.text, products: r.products },
    ]);
    setInput("");
    setTimeout(() => boxRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
  };
  return (
    <div
      className={`flex flex-col bg-[#111114] border border-[#27272A] rounded-2xl overflow-hidden ${full ? "h-[70vh]" : "h-[480px]"}`}
    >
      <div className="px-4 py-3 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] font-bold">
        🤖 চাহিদা সহায় — AI Agent
      </div>
      <div ref={boxRef} className="flex-1 overflow-auto p-3 space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.from === "user" ? "text-right" : ""}>
            <div
              className={`inline-block max-w-[88%] text-left whitespace-pre-line text-sm rounded-2xl px-3.5 py-2.5 ${m.from === "user" ? "bg-[#6366F1]" : "bg-zinc-800"}`}
            >
              {m.text}
            </div>
            {m.products && (
              <div className="flex gap-2 mt-2 overflow-auto pb-1">
                {m.products.map((id) => {
                  const x = PRODUCTS.find((p) => p.id === id)!;
                  return (
                    <div
                      key={id}
                      className="min-w-[150px] bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-left"
                    >
                      <Image src={x.image} alt={x.title} width={48} height={48} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      <p className="text-xs font-semibold mt-1">{x.title}</p>
                      <p className="text-[#06B6D4] font-bold text-sm">{fmt(priceOf(x))}</p>
                      <div className="flex gap-1.5 mt-2">
                        <button
                          onClick={() => add(id)}
                          className="text-[11px] bg-[#6366F1] rounded-lg px-2 py-1.5 font-semibold"
                        >
                          Add to Cart
                        </button>
                        <Link
                          href={`/product/${x.slug}`}
                          className="text-[11px] bg-zinc-800 rounded-lg px-2 py-1.5"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="px-3 pb-2 flex gap-1.5 overflow-auto">
        {QUICK_CHIPS.map((c) => (
          <button
            key={c}
            onClick={() => send(c)}
            className="whitespace-nowrap text-[11px] bg-zinc-800 hover:bg-zinc-700 rounded-full px-2.5 py-1.5"
          >
            {c}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2 p-3 border-t border-zinc-800"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="বাংলা / Banglish / English-এ লিখুন…"
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#6366F1]"
        />
        <button className="bg-[#6366F1] rounded-xl px-3.5">
          <FiSend />
        </button>
      </form>
    </div>
  );
}
export function AgentWidget() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50">
      {open ? (
        <div className="w-[92vw] max-w-sm relative">
          <button
            onClick={() => setOpen(false)}
            className="absolute -top-2 -right-2 z-10 bg-[#EF4444] rounded-full p-1.5"
          >
            <FiX size={14} />
          </button>
          <AgentChat />
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] rounded-full px-5 py-3.5 font-bold shadow-2xl shadow-indigo-900/50"
        >
          🤖 চাহিদা সহায়
        </button>
      )}
    </div>
  );
}
