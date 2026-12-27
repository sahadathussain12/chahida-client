"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { agentReply, ChatTurn, QUICK_CHIPS } from "@/lib/agent";
import { API_URL } from "@/lib/api";
import { fmt, priceOf, Order } from "@/lib/data";
import { fetchMyOrders, mergeOrders } from "@/lib/orders";
import { useStore } from "./store";
import { useAuth } from "./auth-provider";
import { ButtonSpinner } from "./spinner";
import { FiMic, FiMicOff, FiPhone, FiPhoneOff, FiSend, FiVolume2, FiVolumeX, FiX, FiZap, FiCheck } from "react-icons/fi";

// ─────────────────────────────────────────────────────────────────────────────
// Chahida Assistant chat — talks like a real chat:
//  • typing indicator, conversation memory (history sent to the server)
//  • server brain first (LLM when AI_API_KEY is set), local brain as fallback
//  • 🎙️ voice input (browser SpeechRecognition, bn-BD) — no key needed
//  • 🔊 speaker on every bot reply (speechSynthesis, Bangla voice if present)
//  • auto-speak toggle: bot replies are read aloud automatically
// ─────────────────────────────────────────────────────────────────────────────

type Msg = { from: "user" | "bot"; text: string; products?: string[]; chips?: string[]; at?: number };

function BotAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-7 w-7 text-[13px]" : "h-11 w-11 text-xl";
  return (
    <span aria-hidden className={`relative grid ${cls} shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-500 shadow-lg shadow-violet-500/25 ring-2 ring-white`}>
      🤖
      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
    </span>
  );
}
const timeOf = (at?: number) => at ? new Date(at).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" }) : "";

// Bot replies stay in Bangla (main replies live in lib/agent.ts); the hardcoded
// bot messages in this file use \u escapes so the UI chrome stays English-only.
const WELCOME: Msg = {
  from: "bot",
  text: "\u0986\u09b8\u09b8\u09be\u09b2\u09be\u09ae\u09c1 \u0986\u09b2\u09be\u0987\u0995\u09c1\u09ae! 😊 \u0986\u09ae\u09bf \u099a\u09be\u09b9\u09bf\u09a6\u09be \u09b8\u09b9\u09be\u09af\u09bc। \u09ac\u09be\u0982\u09b2\u09be \u09ac\u09be Banglish-\u098f \u09b2\u09bf\u0996\u09c1\u09a8, \u0986\u09ae\u09bf \u09ac\u09be\u0982\u09b2\u09be\u09a4\u09c7\u0987 \u0989\u09a4\u09cd\u09a4\u09b0 \u09a6\u09c7\u09ac। \u099a\u09be\u0987\u09b2\u09c7 🎙️ \u09ae\u09be\u0987\u0995 \u099a\u09c7\u09aa\u09c7 \u09ae\u09c1\u0996\u09c7 \u09ac\u09b2\u09c1\u09a8। \u0986\u099c \u0995\u09c0 \u0996\u09c1\u0981\u099c\u099b\u09c7\u09a8?",
  chips: QUICK_CHIPS,
};

// ── Bangla voice ─────────────────────────────────────────────────────────────
// The bot always speaks Bangla: lang bn-BD, and we explicitly pick a
// bn-BD / bn-IN voice from getVoices(). Voice lists load async in Chrome,
// so wait for voiceschanged (max ~1.5s) before speaking. If the device has
// no Bangla voice at all, we still attempt bn-BD and tell the user (hint)
// to use Chrome / enable a Bangla voice — otherwise an English voice
// reads Bangla script as gibberish or stays silent, which is the bug
// Sahadat reported ("chatbot Bangla bole na").
let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!("speechSynthesis" in window)) return Promise.resolve([]);
  const ready = window.speechSynthesis.getVoices();
  if (ready.length) return Promise.resolve(ready);
  if (!voicesPromise) {
    voicesPromise = new Promise((resolve) => {
      const done = () => resolve(window.speechSynthesis.getVoices());
      window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
      setTimeout(done, 1500); // never hang waiting for voices
    });
  }
  return voicesPromise;
}
function pickBanglaVoice(voices: SpeechSynthesisVoice[]) {
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  return (
    voices.find((v) => norm(v) === "bn-bd") ??
    voices.find((v) => norm(v) === "bn-in") ??
    voices.find((v) => norm(v).startsWith("bn")) ??
    voices.find((v) => /bangla|bengali/i.test(v.name)) ??
    null
  );
}
// Returns true when a real Bangla voice was used.
async function browserSpeak(text: string, onEnd?: () => void): Promise<boolean> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) { onEnd?.(); return false; }
  const clean = text
    .replace(/[•🤖😊🎁🎉👋🎙️🔊]/gu, "")
    .replace(/৳/g, "\u099f\u09be\u0995\u09be ")
    .replace(/\n+/g, ". ")
    .trim();
  const voices = await loadVoices();
  const voice = pickBanglaVoice(voices);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "bn-BD"; // always Bangla, even if no bn voice installed
  utter.rate = 0.95; // slightly slow, clear Bangla
  utter.pitch = 1;
  if (voice) utter.voice = voice;
  if (onEnd) { utter.onend = onEnd; utter.onerror = onEnd; }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
  return !!voice;
}


// ── Server voice first (natural Bangla), browser voice only as fallback ─────
// POST /api/tts returns MP3 in bn-BD-NabanitaNeural. Browser TTS sounded
// very bad on Sahadat's device, so it is now only the backup.
let currentAudio: HTMLAudioElement | null = null;
function stopSpeaking() {
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
async function speakText(text: string, onEnd?: () => void): Promise<boolean> {
  stopSpeaking();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${API_URL}/api/tts`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`TTS ${res.status}`);
    const blob = await res.blob();
    if (!blob.size) throw new Error("TTS empty");
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    const done = () => { URL.revokeObjectURL(url); if (currentAudio === audio) currentAudio = null; onEnd?.(); };
    audio.onended = done;
    audio.onerror = done;
    await audio.play();
    return true; // natural server Bangla voice used → no hint needed
  } catch {
    return browserSpeak(text, onEnd); // server down → browser bn-BD fallback
  }
}

export function AgentChat({ full = false }: { full?: boolean }) {
  const { orders: localOrders, add, catalog, product } = useStore();
  const { user } = useAuth();
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  const [accountOrders, setAccountOrders] = useState<Order[]>([]);
  const orders = mergeOrders(accountOrders, localOrders);
  useEffect(() => {
    if (!localStorage.getItem("chahida-token")) return;
    fetchMyOrders(1, 50)
      .then((d) => setAccountOrders(d.orders))
      .catch(() => {}); // offline/expired token: local orders still work
  }, []);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true); // default ON (after first user interaction)
  const [noBanglaVoice, setNoBanglaVoice] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  // 📞 Voice Call mode — phone-call-like loop: listen → think → speak → listen…
  type CallStatus = "idle" | "connecting" | "listening" | "thinking" | "speaking";
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [muted, setMuted] = useState(false);
  const [callSecs, setCallSecs] = useState(0);
  const [callCaption, setCallCaption] = useState("");
  const callRef = useRef(false);
  const mutedRef = useRef(false);
  const msgsRef = useRef<Msg[]>([WELCOME]);
  useEffect(() => { msgsRef.current = msgs; }, [msgs]);
  useEffect(() => {
    if (callStatus === "idle") return;
    const t = setInterval(() => setCallSecs((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [callStatus === "idle"]);

  // Restore auto-speak preference + warm up the voice list (loads async).
  useEffect(() => {
    const saved = localStorage.getItem("chahida-auto-speak");
    setAutoSpeak(saved === null ? true : saved === "1"); // unset → ON by default
    if ("speechSynthesis" in window) {
loadVoices().then((v) => setNoBanglaVoice(!pickBanglaVoice(v)));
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
    const next = !autoSpeak;
    setAutoSpeak(next);
    localStorage.setItem("chahida-auto-speak", next ? "1" : "0");
    if (!next) stopSpeaking();
  };

  const speakMsg = (idx: number, text: string) => {
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    speakText(text, () => setSpeakingIdx(null)).then((ok) => setNoBanglaVoice(!ok));
  };

  const getReply = async (text: string, history: ChatTurn[]) => {
    let reply: { text: string; products?: string[]; chips?: string[] } | null = null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(`${API_URL}/api/agent`, {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, orders }),
      });
      clearTimeout(timer);
      if (res.ok) reply = await res.json();
    } catch { reply = null; }
    if (reply?.text && !/[\u0980-\u09ff]/.test(reply.text)) reply = null; // bot always speaks Bangla
    if (!reply?.text) reply = agentReply(text, orders, history, catalog);
    return reply;
  };
  const historyOf = (list: Msg[]): ChatTurn[] =>
    list.map((m) => ({ role: m.from === "bot" ? "bot" : "user", text: m.text }));

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;
    const history = historyOf(msgs);
    setMsgs((m) => [...m, { from: "user", text, at: Date.now() }]);
    setInput("");
    setTyping(true);
    const reply = await getReply(text, history);
    setTyping(false);
    const botIdx = msgs.length + 1; // user msg appended above, bot follows it
    setMsgs((m) => [...m, { from: "bot" as const, at: Date.now(), text: reply.text, products: reply.products, chips: reply.chips }]);
    if (autoSpeak) {
      setSpeakingIdx(botIdx);
      speakText(reply.text, () => setSpeakingIdx(null)).then((ok) => setNoBanglaVoice(!ok));
    }
  };

  // ── 📞 Voice Call loop ────────────────────────────────────────────────────
  const speakAndWait = (text: string) =>
    new Promise<void>((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      speakText(text, finish).then((ok) => setNoBanglaVoice(!ok));
      setTimeout(finish, Math.max(8000, text.length * 180)); // never hang the call
    });

  const callListen = () => {
    if (!callRef.current || mutedRef.current) return;
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) { endCall("\u098f\u0987 \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7 \u0995\u09b2 \u09b8\u09be\u09aa\u09cb\u09b0\u09cd\u099f \u0995\u09b0\u09c7 \u09a8\u09be। Chrome \u09ac\u09cd\u09af\u09ac\u09b9\u09be\u09b0 \u0995\u09b0\u09c1\u09a8।"); return; }
    const rec = new Recognition();
    recognitionRef.current = rec;
    rec.lang = "bn-BD";
    rec.interimResults = true;
    rec.continuous = false;
    let got = false;
    setCallStatus("listening");
    setCallCaption("Listening… speak");
    rec.onresult = (e: any) => {
      const last = e.results[e.results.length - 1];
      const transcript = last[0].transcript.trim();
      setCallCaption(transcript);
      if (last.isFinal && transcript) { got = true; callTurn(transcript); }
    };
    rec.onerror = (e: any) => {
      if (!callRef.current) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        endCall("\u09ae\u09be\u0987\u0995\u09c7\u09b0 \u0985\u09a8\u09c1\u09ae\u09a4\u09bf \u09aa\u09be\u0987\u09a8\u09bf। Chrome-\u098f \u09ae\u09be\u0987\u0995 Allow \u0995\u09b0\u09c7 \u0986\u09ac\u09be\u09b0 \u0995\u09b2 \u0995\u09b0\u09c1\u09a8।");
      // no-speech / aborted → onend re-listens
    };
    rec.onend = () => {
      if (callRef.current && !got && !mutedRef.current) setTimeout(callListen, 350);
    };
    try { rec.start(); } catch { setTimeout(callListen, 600); }
  };

  const callTurn = async (text: string) => {
    if (!callRef.current) return;
    const history = historyOf(msgsRef.current);
    setMsgs((m) => [...m, { from: "user", text, at: Date.now() }]);
    setCallStatus("thinking");
    setCallCaption("Thinking…");
    const reply = await getReply(text, history);
    if (!callRef.current) return;
    setMsgs((m) => [...m, { from: "bot", text: reply.text, products: reply.products, chips: reply.chips }]);
    setCallStatus("speaking");
    setCallCaption(reply.text);
    await speakAndWait(reply.text);
    if (callRef.current && !mutedRef.current) callListen();
    else if (callRef.current) { setCallStatus("listening"); setCallCaption("Muted"); }
  };

  const startCall = async () => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setMsgs((m) => [...m, { from: "bot", text: "\u09a6\u09c1\u0983\u0996\u09bf\u09a4, \u098f\u0987 \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7 \u09ad\u09af\u09bc\u09c7\u09b8 \u0995\u09b2 \u09b8\u09be\u09aa\u09cb\u09b0\u09cd\u099f \u0995\u09b0\u09c7 \u09a8\u09be। Chrome \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7 \u0996\u09c1\u09b2\u09c1\u09a8 — \u0995\u09b2, \u09ae\u09be\u0987\u0995 \u09b8\u09ac \u099a\u09b2\u09ac\u09c7।" }]);
      return;
    }
    callRef.current = true;
    mutedRef.current = false;
    setMuted(false);
    setCallSecs(0);
    setCallStatus("connecting");
    setCallCaption("Connecting call…");
    const greet = "\u0986\u09b8\u09b8\u09be\u09b2\u09be\u09ae\u09c1 \u0986\u09b2\u09be\u0987\u0995\u09c1\u09ae! \u0986\u09ae\u09bf \u099a\u09be\u09b9\u09bf\u09a6\u09be \u09b8\u09b9\u09be\u09af\u09bc। \u09ac\u09b2\u09c1\u09a8, \u0986\u099c \u0995\u09c0 \u0996\u09c1\u0981\u099c\u099b\u09c7\u09a8?";
    setCallStatus("speaking");
    setCallCaption(greet);
    await speakAndWait(greet);
    if (callRef.current) callListen();
  };

  const endCall = (note?: string) => {
    callRef.current = false;
    stopSpeaking();
    try { recognitionRef.current?.stop?.(); } catch {}
    setCallStatus("idle");
    setListening(false);
    setMsgs((m) => [...m, { from: "bot", text: note ?? "\u0995\u09b2 \u09b6\u09c7\u09b7 \u09b9\u09b2\u09cb। \u0986\u09ac\u09be\u09b0 \u0995\u09a5\u09be \u09ac\u09b2\u09a4\u09c7 \u099a\u09be\u0987\u09b2\u09c7 \u0995\u09b2 \u09ac\u09be\u099f\u09a8\u09c7 \u099a\u09be\u09aa \u09a6\u09bf\u09a8, \u0985\u09a5\u09ac\u09be \u09b2\u09bf\u0996\u09c1\u09a8। 😊" }]);
  };

  const interruptCall = () => { // stop bot talking, listen to user right away
    stopSpeaking();
    if (callRef.current && !mutedRef.current) callListen();
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) { try { recognitionRef.current?.stop?.(); } catch {} setCallCaption("Muted"); }
    else if (callRef.current && callStatus !== "speaking") callListen();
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
          text: "\u09a6\u09c1\u0983\u0996\u09bf\u09a4, \u098f\u0987 \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7 \u09ad\u09af\u09bc\u09c7\u09b8 \u0987\u09a8\u09aa\u09c1\u099f \u09b8\u09be\u09aa\u09cb\u09b0\u09cd\u099f \u0995\u09b0\u09c7 \u09a8\u09be। Chrome \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7 \u099a\u09c7\u09b7\u09cd\u099f\u09be \u0995\u09b0\u09c1\u09a8, \u0985\u09a5\u09ac\u09be \u09b2\u09bf\u0996\u09c7 \u09aa\u09be\u09a0\u09be\u09a8 — \u0986\u09ae\u09bf \u0986\u099b\u09bf। 😊",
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
          { from: "bot", text: "\u09ae\u09be\u0987\u0995\u09c7\u09b0 \u0985\u09a8\u09c1\u09ae\u09a4\u09bf \u09aa\u09be\u0987\u09a8\u09bf। \u09ac\u09cd\u09b0\u09be\u0989\u099c\u09be\u09b0\u09c7\u09b0 address bar-\u098f \u09ae\u09be\u0987\u0995 Allow \u0995\u09b0\u09c7 \u0986\u09ac\u09be\u09b0 \u099a\u09c7\u09b7\u09cd\u099f\u09be \u0995\u09b0\u09c1\u09a8। 🎙️" },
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
    <div className={`relative flex flex-col overflow-hidden rounded-[28px] border border-violet-100 bg-[#FBFAFF] shadow-2xl shadow-violet-600/10 ${full ? "h-[68dvh] min-h-[480px] sm:h-[72vh] sm:min-h-[540px]" : "h-[min(560px,78vh)]"}`}>
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-700 via-violet-600 to-amber-500 px-4 py-3.5 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-white/15 blur-xl" />
        <div aria-hidden className="pointer-events-none absolute -left-8 -bottom-16 h-28 w-28 rounded-full bg-amber-300/30 blur-xl" />
        <div className="relative flex items-center gap-3">
          <BotAvatar />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-extrabold leading-tight">Chahida Assistant</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-white/90">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
              {typing ? "Typing…" : "Online — type or speak"}
            </p>
          </div>
          <button onClick={startCall} title="Voice call" className="grid h-10 w-10 place-items-center rounded-full bg-emerald-400 text-emerald-950 shadow-lg shadow-emerald-900/20 transition hover:scale-105 active:scale-95">
            <FiPhone />
          </button>
          <button onClick={toggleAutoSpeak} title={autoSpeak ? "Auto voice off" : "Auto voice on"} className={`grid h-10 w-10 place-items-center rounded-full shadow-lg transition hover:scale-105 active:scale-95 ${autoSpeak ? "bg-white text-violet-700" : "bg-white/20 text-white backdrop-blur"}`}>
            {autoSpeak ? <FiVolume2 /> : <FiVolumeX />}
          </button>
        </div>
      </div>

      {callStatus !== "idle" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-violet-100 via-white to-violet-50 px-6 py-8 text-center text-zinc-900">
          <div>
            <p className="text-xs font-semibold text-violet-600">Chahida Assistant • Voice Call</p>
            <p className="mt-1 font-mono text-sm">{String(Math.floor(callSecs/60)).padStart(2,"0")}:{String(callSecs%60).padStart(2,"0")}</p>
          </div>
          <div className="flex flex-col items-center gap-4">
            <div className={`grid h-28 w-28 place-items-center rounded-[36px] bg-gradient-to-br from-violet-600 to-amber-500 text-5xl shadow-2xl shadow-violet-600/30 ${callStatus==="listening" ? "animate-pulse ring-8 ring-emerald-400/30" : callStatus==="speaking" ? "animate-bounce ring-8 ring-violet-400/30" : ""}`}>🤖</div>
            <p className="text-lg font-extrabold">Chahida Assistant</p>
            <p className="text-sm font-semibold text-emerald-700">{muted ? "🔇 Muted" : callStatus==="connecting" ? "Connecting…" : callStatus==="listening" ? "🎙️ Listening… speak" : callStatus==="thinking" ? "Thinking…" : "🔊 Speaking…"}</p>
            <p className="max-h-24 max-w-[280px] overflow-auto whitespace-pre-line text-xs leading-relaxed text-zinc-600">{callCaption}</p>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={toggleMute} title={muted ? "Unmute" : "Mute"} className={`rounded-full p-4 shadow ${muted ? "bg-amber-400 text-black" : "bg-white text-zinc-700"}`}>{muted ? <FiMicOff size={20}/> : <FiMic size={20}/>}</button>
            {callStatus==="speaking" && <button onClick={interruptCall} className="rounded-full bg-white px-4 py-3 text-xs font-semibold shadow">Stop — I will speak</button>}
            <button onClick={() => endCall()} title="End call" className="rounded-full bg-red-500 p-4 text-white shadow-lg shadow-red-500/30 hover:bg-red-600"><FiPhoneOff size={22}/></button>
          </div>
        </div>
      )}

      {noBanglaVoice && (
        <div className="border-b border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] leading-relaxed text-amber-900">
          🔊 No Bangla voice found on this device. Open in Chrome and enable <b>Bangla voice / Text-to-speech</b>. Written replies will stay in Bangla.
        </div>
      )}

      {/* Messages */}
      <div ref={boxRef} className="flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.08),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(217,119,6,0.08),transparent_45%)] px-3.5 py-4 sm:px-4">
        <p className="mx-auto w-fit rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-zinc-500 shadow-sm ring-1 ring-violet-100">Today</p>
        {msgs.map((m, i) => (
          <div key={i} className={`flex items-end gap-2 ${m.from === "user" ? "flex-row-reverse" : ""}`}>
            {m.from === "bot" ? <BotAvatar size="sm" /> : (
              <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-2xl bg-zinc-900 text-[11px] font-bold text-white ring-2 ring-white">You</span>
            )}
            <div className={`max-w-[82%] sm:max-w-[76%] ${m.from === "user" ? "text-right" : ""}`}>
              <div className={`whitespace-pre-line px-4 py-3 text-left text-sm leading-relaxed shadow-sm ${
                m.from === "user"
                  ? "rounded-[22px] rounded-br-md bg-gradient-to-br from-violet-600 to-violet-500 text-white shadow-violet-600/20"
                  : "rounded-[22px] rounded-bl-md bg-white text-zinc-800 ring-1 ring-violet-100"
              }`}>
                {m.text}
                {m.from === "bot" && (
                  <button onClick={() => speakMsg(i, m.text)} title={speakingIdx === i ? "Stop" : "Listen"}
                    className={`ml-2 inline-grid h-6 w-6 translate-y-1 place-items-center rounded-full transition ${speakingIdx === i ? "animate-pulse bg-amber-500 text-white" : "bg-violet-50 text-violet-700 hover:bg-violet-100"}`}>
                    <FiVolume2 size={12} />
                  </button>
                )}
              </div>
              {m.at ? <p className="mt-1 px-1 text-[10px] font-medium text-zinc-400">{timeOf(m.at)}{m.from === "user" ? " ✓✓" : ""}</p> : null}
              {m.products && (
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1 text-left">
                  {m.products.map((id) => {
                    const x = product(id); // DB catalog (seller products included)
                    if (!x) return null;
                    return (
                      <div key={id} className="min-w-[158px] rounded-2xl bg-white p-3 shadow-sm ring-1 ring-violet-100">
                        {x.image ? (
                          <Image src={x.image} alt={x.title} width={160} height={96} className="h-20 w-full rounded-xl object-cover" />
                        ) : (
                          <div className="grid h-20 w-full place-items-center rounded-xl bg-violet-50 text-3xl" aria-label={x.title}>{x.emoji}</div>
                        )}
                        <p className="mt-2 line-clamp-2 text-xs font-bold text-zinc-800">{x.title}</p>
                        <p className="mt-0.5 text-sm font-extrabold text-amber-600">{fmt(priceOf(x))}</p>
                        <div className="mt-2 flex gap-1.5">
                          {user?.role !== "ADMIN" && (<button onClick={() => add(id)} className="flex-1 rounded-lg bg-violet-600 px-2 py-1.5 text-[11px] font-bold text-white transition hover:bg-violet-700 active:scale-95">Add to Cart</button>)}
                          <Link href={`/product/${x.slug}`} className="rounded-lg bg-violet-50 px-2 py-1.5 text-[11px] font-semibold text-violet-700">Details</Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {typing && (
          <div className="flex items-end gap-2" aria-label="Chahida Assistant is typing">
            <BotAvatar size="sm" />
            <div className="flex items-center gap-1.5 rounded-[22px] rounded-bl-md bg-white px-4 py-3.5 shadow-sm ring-1 ring-violet-100">
              <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500 [animation-delay:0ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-fuchsia-500 [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-amber-500 [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>

      {/* Quick replies */}
      <div className="flex gap-2 overflow-x-auto px-3.5 pb-2.5 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((c) => (
          <button key={c} onClick={() => send(c)} disabled={typing}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white px-3 py-2 text-[11px] font-semibold text-violet-700 shadow-sm ring-1 ring-violet-200 transition hover:bg-violet-600 hover:text-white active:scale-95 disabled:opacity-50">
            <FiZap size={11} /> {c}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-violet-100 bg-white/80 p-3 backdrop-blur">
        <div className="flex items-center gap-2 rounded-full bg-violet-50/80 p-1.5 ring-1 ring-violet-100 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-violet-400">
          <button type="button" onClick={() => startListening()} title={listening ? "Stop listening" : "Speak (Bangla)"}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition active:scale-95 ${listening ? "animate-pulse bg-red-500 text-white" : "bg-white text-violet-700 shadow-sm hover:bg-violet-100"}`}>
            <FiMic />
          </button>
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? "Listening… speak 🎙️" : "Write in Bangla / Banglish…"}
            className="min-w-0 flex-1 bg-transparent px-1 text-sm text-zinc-900 outline-none placeholder:text-zinc-400" />
          <button disabled={typing || !input.trim()} aria-label="Send"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-lg shadow-violet-600/25 transition hover:scale-105 active:scale-95 disabled:opacity-40 disabled:shadow-none">
            {typing ? <ButtonSpinner /> : <FiSend className="-translate-x-px translate-y-px" />}
          </button>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1 text-center text-[10px] text-zinc-400"><FiCheck size={10}/> I understand both Bangla/Banglish • Auto voice {autoSpeak ? "ON" : "OFF"}</p>
      </form>
    </div>
  );
}
export function AgentWidget() {
  const [open, setOpen] = useState(false);
  const { cartOpen } = useStore();
  const pathname = usePathname();
  // Never cover the cart drawer's Checkout button or checkout actions.
  if (cartOpen || pathname?.startsWith("/checkout")) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-40">
      {open ? (
        <div className="relative w-[94vw] max-w-[400px]">
          <button
            onClick={() => setOpen(false)}
            className="absolute -top-2 -right-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-red-500 text-white shadow-lg transition hover:scale-105 active:scale-95"
          >
            <FiX size={14} />
          </button>
          <AgentChat />
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-700 to-amber-500 px-5 py-3.5 font-extrabold text-white shadow-2xl shadow-violet-600/40 ring-2 ring-white transition hover:scale-105 active:scale-95"
        >
          🤖 Chahida Assistant
        </button>
      )}
    </div>
  );
}
