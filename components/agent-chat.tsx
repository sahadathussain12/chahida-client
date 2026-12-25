"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { agentReply, ChatTurn, QUICK_CHIPS } from "@/lib/agent";
import { API_URL } from "@/lib/api";
import { PRODUCTS, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";
import { FiMic, FiSend, FiVolume2, FiVolumeX, FiX } from "react-icons/fi";

// ─────────────────────────────────────────────────────────────────────────────
// Chahida Sahay chat — talks like a real chat:
//  • typing indicator, conversation memory (history sent to the server)
//  • server brain first (LLM when AI_API_KEY is set), local brain as fallback
//  • 🎙️ voice input (browser SpeechRecognition, bn-BD) — no key needed
//  • 🔊 speaker on every bot reply (speechSynthesis, Bangla voice if present)
//  • auto-speak toggle: bot replies are read aloud automatically
// ─────────────────────────────────────────────────────────────────────────────

type Msg = { from: "user" | "bot"; text: string; products?: string[]; chips?: string[] };

const WELCOME: Msg = {
  from: "bot",
  text: "আসসালামু আলাইকুম! 😊 আমি চাহিদা সহায়। বাংলা, Banglish বা English — যেভাবে ইচ্ছা লিখুন, চাইলে 🎙️ মাইক চেপে মুখে বলুন। আজ কী খুঁজছেন?",
  chips: QUICK_CHIPS,
};

// Pick a Bangla voice for Bangla script; English voice reads Banglish better.
function speakText(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const clean = text
    .replace(/[•🤖😊🎁🎉👋🎙️🔊]/gu, "")
    .replace(/\n+/g, ". ")
    .trim();
  const isBangla = /[ঀ-৿]/.test(clean);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = isBangla ? "bn-BD" : "en-US";
  utter.rate = 0.98;
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang.toLowerCase().startsWith(isBangla ? "bn" : "en")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("bn"));
  if (voice) utter.voice = voice;
  if (onEnd) {
    utter.onend = onEnd;
    utter.onerror = onEnd;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export function AgentChat({ full = false }: { full?: boolean }) {
  const { orders, add } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Restore auto-speak preference + warm up the voice list (loads async).
  useEffect(() => {
    setAutoSpeak(localStorage.getItem("chahida-auto-speak") === "1");
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      recognitionRef.current?.stop?.();
    };
  }, []);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: 99999, behavior: "smooth" });
  }, [msgs, typing]);

  const toggleAutoSpeak = () => {
    setAutoSpeak((v) => {
      localStorage.setItem("chahida-auto-speak", v ? "0" : "1");
      if (v && "speechSynthesis" in window) window.speechSynthesis.cancel();
      return !v;
    });
  };

  const speakMsg = (idx: number, text: string) => {
    if (speakingIdx === idx) {
      window.speechSynthesis?.cancel();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    speakText(text, () => setSpeakingIdx(null));
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;
    const history: ChatTurn[] = msgs.map((m) => ({
      role: m.from === "bot" ? "bot" : "user",
      text: m.text,
    }));
    setMsgs((m) => [...m, { from: "user", text }]);
    setInput("");
    setTyping(true);

    let reply: { text: string; products?: string[]; chips?: string[] } | null = null;
    try {
      // Server brain first (real LLM when AI_API_KEY is configured there).
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(`${API_URL}/api/agent`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, orders }),
      });
      clearTimeout(timer);
      if (res.ok) reply = await res.json();
    } catch {
      reply = null; // server offline → local brain below
    }
    if (!reply?.text) {
      // Local conversational brain, with a short human-like typing pause.
      await new Promise((r) => setTimeout(r, 700));
      reply = agentReply(text, orders, history);
    }

    setTyping(false);
    setMsgs((m) => {
      const next = [...m, { from: "bot" as const, text: reply!.text, products: reply!.products, chips: reply!.chips }];
      if (autoSpeak) {
        const idx = next.length - 1;
        setSpeakingIdx(idx);
        speakText(reply!.text, () => setSpeakingIdx(null));
      }
      return next;
    });
  };

  // 🎙️ Voice input — browser SpeechRecognition (Chrome/Edge), bn-BD first.
  const startListening = (lang = "bn-BD", isRetry = false) => {
    const Recognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setMsgs((m) => [
        ...m,
        {
          from: "bot",
          text: "দুঃখিত, এই ব্রাউজারে ভয়েস ইনপুট সাপোর্ট করে না। Chrome ব্রাউজারে চেষ্টা করুন, অথবা লিখে পাঠান — আমি আছি। 😊",
        },
      ]);
      return;
    }
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }
    const rec = new Recognition();
    recognitionRef.current = rec;
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = (e: any) => {
      setListening(false);
      if (e.error === "language-not-supported" && !isRetry) {
        startListening("en-US", true); // graceful fallback
      } else if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setMsgs((m) => [
          ...m,
          { from: "bot", text: "মাইকের অনুমতি পাইনি। ব্রাউজারের address bar-এ মাইক Allow করে আবার চেষ্টা করুন। 🎙️" },
        ]);
      }
    };
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) send(transcript);
    };
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const lastBot = [...msgs].reverse().find((m) => m.from === "bot");
  const chips = lastBot?.chips?.length ? lastBot.chips : QUICK_CHIPS;

  return (
    <div
      className={`flex flex-col bg-[#111114] border border-[#27272A] rounded-2xl overflow-hidden ${full ? "h-[70vh]" : "h-[480px]"}`}
    >
      <div className="px-4 py-3 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] flex items-center justify-between gap-2">
        <div>
          <p className="font-bold leading-tight">🤖 চাহিদা সহায়</p>
          <p className="text-[11px] opacity-90 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-300 inline-block" />
            online — লিখুন বা 🎙️ মুখে বলুন
          </p>
        </div>
        <button
          onClick={toggleAutoSpeak}
          title={autoSpeak ? "Auto voice off করুন" : "Auto voice on করুন — উত্তর শুনতে পাবেন"}
          className={`flex items-center gap-1.5 text-[11px] font-semibold rounded-full px-2.5 py-1.5 transition ${
            autoSpeak ? "bg-white text-[#4F46E5]" : "bg-white/20 hover:bg-white/30"
          }`}
        >
          {autoSpeak ? <FiVolume2 /> : <FiVolumeX />}
          Auto voice {autoSpeak ? "ON" : "OFF"}
        </button>
      </div>

      <div ref={boxRef} className="flex-1 overflow-auto p-3 space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.from === "user" ? "text-right" : ""}>
            <div
              className={`inline-block max-w-[88%] text-left whitespace-pre-line text-sm rounded-2xl px-3.5 py-2.5 ${
                m.from === "user" ? "bg-[#6366F1] rounded-br-md" : "bg-zinc-800 rounded-bl-md"
              }`}
            >
              {m.text}
              {m.from === "bot" && (
                <button
                  onClick={() => speakMsg(i, m.text)}
                  title={speakingIdx === i ? "থামান" : "শুনুন"}
                  className={`ml-2 align-middle rounded-full p-1 transition ${
                    speakingIdx === i ? "bg-[#06B6D4] text-black animate-pulse" : "bg-zinc-700 hover:bg-zinc-600"
                  }`}
                >
                  <FiVolume2 size={12} />
                </button>
              )}
            </div>
            {m.products && (
              <div className="flex gap-2 mt-2 overflow-auto pb-1">
                {m.products.map((id) => {
                  const x = PRODUCTS.find((p) => p.id === id);
                  if (!x) return null;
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

        {typing && (
          <div>
            <div className="inline-flex items-center gap-1 bg-zinc-800 rounded-2xl rounded-bl-md px-3.5 py-3">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>

      <div className="px-3 pb-2 flex gap-1.5 overflow-auto">
        {chips.map((c) => (
          <button
            key={c}
            onClick={() => send(c)}
            disabled={typing}
            className="whitespace-nowrap text-[11px] bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 rounded-full px-2.5 py-1.5"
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
        <button
          type="button"
          onClick={() => startListening()}
          title={listening ? "শোনা থামান" : "মুখে বলুন (বাংলা)"}
          className={`rounded-xl px-3 transition ${
            listening
              ? "bg-[#EF4444] animate-pulse"
              : "bg-zinc-800 hover:bg-zinc-700"
          }`}
        >
          <FiMic />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "শুনছি… বলুন 🎙️" : "বাংলা / Banglish / English-এ লিখুন…"}
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#6366F1]"
        />
        <button disabled={typing} className="bg-[#6366F1] disabled:opacity-50 rounded-xl px-3.5">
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
