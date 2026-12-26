"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { agentReply, ChatTurn, QUICK_CHIPS } from "@/lib/agent";
import { API_URL } from "@/lib/api";
import { PRODUCTS, fmt, priceOf } from "@/lib/data";
import { useStore } from "./store";
import { Spinner, ButtonSpinner } from "./spinner";
import { FiMic, FiMicOff, FiPhone, FiPhoneOff, FiSend, FiVolume2, FiVolumeX, FiX } from "react-icons/fi";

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
  text: "আসসালামু আলাইকুম! 😊 আমি চাহিদা সহায়। বাংলা বা Banglish-এ লিখুন, আমি বাংলাতেই উত্তর দেব। চাইলে 🎙️ মাইক চেপে মুখে বলুন। আজ কী খুঁজছেন?",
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
    .replace(/৳/g, "টাকা ")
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
  const { orders, add } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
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
    setAutoSpeak((v) => {
      localStorage.setItem("chahida-auto-speak", v ? "0" : "1");
      if (v) stopSpeaking();
      return !v;
    });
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
    if (reply?.text && !/[ঀ-৿]/.test(reply.text)) reply = null; // bot always speaks Bangla
    if (!reply?.text) reply = agentReply(text, orders, history);
    return reply;
  };
  const historyOf = (list: Msg[]): ChatTurn[] =>
    list.map((m) => ({ role: m.from === "bot" ? "bot" : "user", text: m.text }));

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;
    const history = historyOf(msgs);
    setMsgs((m) => [...m, { from: "user", text }]);
    setInput("");
    setTyping(true);
    const reply = await getReply(text, history);
    setTyping(false);
    setMsgs((m) => {
      const next = [...m, { from: "bot" as const, text: reply.text, products: reply.products, chips: reply.chips }];
      if (autoSpeak) {
        const idx = next.length - 1;
        setSpeakingIdx(idx);
        speakText(reply.text, () => setSpeakingIdx(null)).then((ok) => setNoBanglaVoice(!ok));
      }
      return next;
    });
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
    if (!Recognition) { endCall("এই ব্রাউজারে কল সাপোর্ট করে না। Chrome ব্যবহার করুন।"); return; }
    const rec = new Recognition();
    recognitionRef.current = rec;
    rec.lang = "bn-BD";
    rec.interimResults = true;
    rec.continuous = false;
    let got = false;
    setCallStatus("listening");
    setCallCaption("শুনছি… বলুন");
    rec.onresult = (e: any) => {
      const last = e.results[e.results.length - 1];
      const transcript = last[0].transcript.trim();
      setCallCaption(transcript);
      if (last.isFinal && transcript) { got = true; callTurn(transcript); }
    };
    rec.onerror = (e: any) => {
      if (!callRef.current) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        endCall("মাইকের অনুমতি পাইনি। Chrome-এ মাইক Allow করে আবার কল করুন।");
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
    setMsgs((m) => [...m, { from: "user", text }]);
    setCallStatus("thinking");
    setCallCaption("ভাবছি…");
    const reply = await getReply(text, history);
    if (!callRef.current) return;
    setMsgs((m) => [...m, { from: "bot", text: reply.text, products: reply.products, chips: reply.chips }]);
    setCallStatus("speaking");
    setCallCaption(reply.text);
    await speakAndWait(reply.text);
    if (callRef.current && !mutedRef.current) callListen();
    else if (callRef.current) { setCallStatus("listening"); setCallCaption("Mute করা আছে"); }
  };

  const startCall = async () => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setMsgs((m) => [...m, { from: "bot", text: "দুঃখিত, এই ব্রাউজারে ভয়েস কল সাপোর্ট করে না। Chrome ব্রাউজারে খুলুন — কল, মাইক সব চলবে।" }]);
      return;
    }
    callRef.current = true;
    mutedRef.current = false;
    setMuted(false);
    setCallSecs(0);
    setCallStatus("connecting");
    setCallCaption("কল সংযোগ হচ্ছে…");
    const greet = "আসসালামু আলাইকুম! আমি চাহিদা সহায়। বলুন, আজ কী খুঁজছেন?";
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
    setMsgs((m) => [...m, { from: "bot", text: note ?? "কল শেষ হলো। আবার কথা বলতে চাইলে কল বাটনে চাপ দিন, অথবা লিখুন। 😊" }]);
  };

  const interruptCall = () => { // stop bot talking, listen to user right away
    stopSpeaking();
    if (callRef.current && !mutedRef.current) callListen();
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) { try { recognitionRef.current?.stop?.(); } catch {} setCallCaption("Mute করা আছে"); }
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
      className={`relative flex flex-col bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl overflow-hidden ${full ? "h-[70vh]" : "h-[480px]"}`}
    >
      <div className="px-4 py-3 bg-gradient-to-r from-[#7C3AED] to-[#D97706] flex items-center justify-between gap-2">
        <div>
          <p className="font-bold leading-tight">🤖 চাহিদা সহায়</p>
          <p className="text-[11px] opacity-90 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-300 inline-block" />
            online — লিখুন বা 🎙️ মুখে বলুন
          </p>
        </div>
        <button
          onClick={startCall}
          title="ভয়েস কল করুন — ফোন কলের মতো কথা বলুন"
          className="flex items-center gap-1.5 text-[11px] font-bold rounded-full px-3 py-1.5 bg-emerald-400 text-black hover:bg-emerald-300 transition"
        >
          <FiPhone /> কল
        </button>
        <button
          onClick={toggleAutoSpeak}
          title={autoSpeak ? "Auto voice off করুন" : "Auto voice on করুন — উত্তর শুনতে পাবেন"}
          className={`flex items-center gap-1.5 text-[11px] font-semibold rounded-full px-2.5 py-1.5 transition ${
            autoSpeak ? "bg-white text-[#7C3AED]" : "bg-white/20 hover:bg-white/30"
          }`}
        >
          {autoSpeak ? <FiVolume2 /> : <FiVolumeX />}
          Auto voice {autoSpeak ? "ON" : "OFF"}
        </button>
      </div>

      {callStatus !== "idle" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-[#EDE9FE] via-[#FFFFFF] to-black px-6 py-8 text-center">
          <div>
            <p className="text-xs opacity-70">চাহিদা সহায় • ভয়েস কল</p>
            <p className="text-sm font-mono mt-1">{String(Math.floor(callSecs/60)).padStart(2,"0")}:{String(callSecs%60).padStart(2,"0")}</p>
          </div>
          <div className="flex flex-col items-center gap-4">
            <div className={`w-28 h-28 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#D97706] flex items-center justify-center text-5xl shadow-2xl ${callStatus==="listening" ? "animate-pulse ring-8 ring-emerald-400/30" : callStatus==="speaking" ? "animate-bounce ring-8 ring-indigo-400/30" : ""}`}>🤖</div>
            <p className="font-bold text-lg">চাহিদা সহায়</p>
            <p className="text-sm text-emerald-700 font-semibold">
              {muted ? "🔇 Mute করা" : callStatus==="connecting" ? "সংযোগ হচ্ছে…" : callStatus==="listening" ? "🎙️ শুনছি… বলুন" : callStatus==="thinking" ? "ভাবছি…" : "🔊 বলছি…"}
            </p>
            <p className="text-xs opacity-80 max-w-[280px] max-h-24 overflow-auto whitespace-pre-line">{callCaption}</p>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={toggleMute} title={muted ? "Unmute" : "Mute"} className={`rounded-full p-4 ${muted ? "bg-amber-400 text-black" : "bg-zinc-100"}`}>
              {muted ? <FiMicOff size={20}/> : <FiMic size={20}/>}
            </button>
            {callStatus==="speaking" && (
              <button onClick={interruptCall} className="rounded-full px-4 py-3 bg-zinc-100 text-xs font-semibold">থামিয়ে আমি বলি</button>
            )}
            <button onClick={() => endCall()} title="কল শেষ করুন" className="rounded-full p-4 bg-[#EF4444] hover:bg-red-500">
              <FiPhoneOff size={22}/>
            </button>
          </div>
        </div>
      )}
      {noBanglaVoice && (
        <div className="px-3 py-2 bg-amber-500/15 border-b border-amber-500/30 text-[11px] leading-relaxed">
          🔊 আপনার ডিভাইসে বাংলা ভয়েস পাওয়া যায়নি, তাই শব্দ ঠিকমতো শোনা নাও যেতে পারে।
          Chrome ব্রাউজারে খুলুন এবং ডিভাইসের Settings থেকে <b>Bangla (বাংলা) voice / Text-to-speech</b> চালু করুন।
          লেখা উত্তর বাংলাতেই থাকবে।
        </div>
      )}
      <div ref={boxRef} className="flex-1 overflow-auto p-3 space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.from === "user" ? "text-right" : ""}>
            <div
              className={`inline-block max-w-[88%] text-left whitespace-pre-line text-sm rounded-2xl px-3.5 py-2.5 ${
                m.from === "user" ? "bg-[#7C3AED] rounded-br-md" : "bg-zinc-100 rounded-bl-md"
              }`}
            >
              {m.text}
              {m.from === "bot" && (
                <button
                  onClick={() => speakMsg(i, m.text)}
                  title={speakingIdx === i ? "থামান" : "শুনুন"}
                  className={`ml-2 align-middle rounded-full p-1 transition ${
                    speakingIdx === i ? "bg-[#D97706] text-black animate-pulse" : "bg-zinc-200 hover:bg-zinc-200"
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
                      className="min-w-[150px] bg-white border border-zinc-200 rounded-xl p-3 text-left"
                    >
                      <Image src={x.image} alt={x.title} width={48} height={48} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      <p className="text-xs font-semibold mt-1">{x.title}</p>
                      <p className="text-[#D97706] font-bold text-sm">{fmt(priceOf(x))}</p>
                      <div className="flex gap-1.5 mt-2">
                        <button
                          onClick={() => add(id)}
                          className="text-[11px] bg-[#7C3AED] rounded-lg px-2 py-1.5 font-semibold"
                        >
                          Add to Cart
                        </button>
                        <Link
                          href={`/product/${x.slug}`}
                          className="text-[11px] bg-zinc-100 rounded-lg px-2 py-1.5"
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
            <div className="inline-flex items-center gap-2 bg-zinc-100 rounded-2xl rounded-bl-md px-3.5 py-3">
              <Spinner size="sm" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce [animation-delay:300ms]" />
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
            className="whitespace-nowrap text-[11px] bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 rounded-full px-2.5 py-1.5"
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
        className="flex gap-2 p-3 border-t border-zinc-200"
      >
        <button
          type="button"
          onClick={() => startListening()}
          title={listening ? "শোনা থামান" : "মুখে বলুন (বাংলা)"}
          className={`rounded-xl px-3 transition ${
            listening
              ? "bg-[#EF4444] animate-pulse"
              : "bg-zinc-100 hover:bg-zinc-200"
          }`}
        >
          <FiMic />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "শুনছি… বলুন 🎙️" : "বাংলা / Banglish-এ লিখুন…"}
          className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#7C3AED]"
        />
        <button disabled={typing} className="bg-[#7C3AED] disabled:opacity-50 rounded-xl px-3.5" aria-label="পাঠান">
          {typing ? <ButtonSpinner /> : <FiSend />}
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
          className="bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-full px-5 py-3.5 font-bold shadow-2xl shadow-indigo-900/50"
        >
          🤖 চাহিদা সহায়
        </button>
      )}
    </div>
  );
}
