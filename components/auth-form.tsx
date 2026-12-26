"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiPhone,
  FiShield,
  FiShoppingBag,
  FiTruck,
  FiUser,
} from "react-icons/fi";
import { API_URL } from "@/lib/api";
import { useAuth } from "./auth-provider";
import { ButtonSpinner, Spinner } from "./spinner";

// Google login (OAuth redirect flow): when NEXT_PUBLIC_GOOGLE_CLIENT_ID is
// set, the button links to the server's GET /api/auth/google, which sends
// the browser to Google and handles /api/auth/google/callback server-side.
// Without it, an honest disabled button shows — no fake Google login.
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured:
    "Google login এখনো setup হয়নি — server/client env-এ Google Client ID বসাতে হবে।",
  google_cancelled: "Google login বাতিল করা হয়েছে।",
  google_failed: "Google login হয়নি, আবার চেষ্টা করুন।",
};

// Official multicolour Google "G".
function GoogleIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

// Slowly drifting decorative shape (background / side panel).
function FloatShape({
  className,
  delay = 0,
  duration = 7,
}: {
  className: string;
  delay?: number;
  duration?: number;
}) {
  return (
    <motion.span
      aria-hidden
      className={`pointer-events-none absolute rounded-full ${className}`}
      animate={{ y: [0, -18, 0], x: [0, 10, 0], rotate: [0, 12, 0] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const inputWrap =
  "group flex items-center gap-3 rounded-2xl border border-[#E4E4E7] bg-white px-4 transition-all duration-200 focus-within:border-[#7C3AED] focus-within:ring-4 focus-within:ring-violet-100 hover:border-violet-300";
const inputCls =
  "w-full bg-transparent py-3.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [nextPath, setNextPath] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const [shake, setShake] = useState(0);

  // The server bounces failed Google logins back to /login?error=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    if (error && GOOGLE_ERRORS[error]) setGoogleError(GOOGLE_ERRORS[error]);
    // Safe return path only (internal product pages), never an open redirect.
    const next = params.get("next") || "";
    if (/^\/product\/[a-z0-9-]+$/i.test(next)) setNextPath(next);
  }, []);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", role: "CUSTOMER" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? form
            : { email: form.email, password: form.password },
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      login(data.token, data.user);
      // Success animation first, then navigate.
      setSuccess(true);
      toast.success(mode === "register" ? "Account তৈরি হয়েছে! স্বাগতম 🎉" : "Login হয়েছে! স্বাগতম 🎉");
      const target =
        nextPath ||
        (data.user.role === "ADMIN"
          ? "/dashboard/admin"
          : data.user.role === "SELLER"
            ? "/dashboard/seller"
            : "/");
      setTimeout(() => router.push(target), 1100);
    } catch (err) {
      setShake((s) => s + 1);
      toast.error(
        err instanceof TypeError
          ? "Server চলছে না — আগে chahida-server চালু করুন (npm run dev)"
          : err instanceof Error
            ? err.message
            : "Something went wrong",
      );
      setBusy(false);
    }
  }

  const features = [
    { Icon: FiShoppingBag, text: "৮ ক্যাটাগরির পণ্য এক জায়গায়" },
    { Icon: FiTruck, text: "সারাদেশে Cash on Delivery" },
    { Icon: FiShield, text: "Digital Warranty Vault — মেমো হারাবে না" },
  ];

  return (
    <div className="relative overflow-hidden px-4 py-10 sm:py-14">
      {/* Floating background shapes */}
      <FloatShape className="left-[6%] top-10 h-24 w-24 bg-violet-300/30 blur-xl" />
      <FloatShape className="right-[8%] top-24 h-32 w-32 bg-amber-300/30 blur-2xl" delay={1.2} duration={9} />
      <FloatShape className="bottom-8 left-[16%] h-16 w-16 bg-violet-400/20 blur-lg" delay={0.6} duration={8} />
      <FloatShape className="bottom-16 right-[14%] h-10 w-10 border-2 border-violet-300/50" delay={1.8} duration={6} />

      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_24px_70px_-20px_rgba(124,58,237,0.35)] md:grid-cols-[1fr_1.15fr]"
      >
        {/* Side panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#7C3AED] via-[#8B5CF6] to-[#D97706] px-7 py-8 text-white sm:px-9 md:py-12">
          <FloatShape className="-right-8 -top-8 h-36 w-36 bg-white/15 blur-md" duration={8} />
          <FloatShape className="-bottom-10 -left-6 h-32 w-32 bg-white/10 blur-md" delay={1} duration={10} />
          <FloatShape className="right-10 top-1/2 h-8 w-8 border-2 border-white/40" delay={0.4} duration={6} />
          <motion.div variants={container} initial="hidden" animate="show" className="relative">
            <motion.p variants={item} className="text-3xl font-extrabold tracking-tight">
              চাহিদা <span className="text-amber-200">Chahida</span>
            </motion.p>
            <motion.p variants={item} className="mt-2 text-sm leading-relaxed text-violet-100">
              প্রতিদিনের চাহিদা, এক ঠিকানায়।
              <br />
              {mode === "register"
                ? "এক মিনিটে account খুলুন, কেনাকাটা শুরু করুন।"
                : "আবার স্বাগতম! Login করে কেনাকাটা চালিয়ে যান।"}
            </motion.p>
            <div className="mt-7 hidden space-y-3.5 md:block">
              {features.map(({ Icon, text }) => (
                <motion.div key={text} variants={item} className="flex items-center gap-3 text-sm font-medium">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                    <Icon size={17} />
                  </span>
                  {text}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Form panel */}
        <div className="relative px-6 py-8 sm:px-9 md:py-10">
          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white/95 px-6 text-center backdrop-blur-sm"
              >
                <motion.span
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#D97706] text-white shadow-lg shadow-violet-300"
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.18, type: "spring", stiffness: 300, damping: 14 }}
                  >
                    <FiCheck size={40} strokeWidth={3} />
                  </motion.span>
                </motion.span>
                {[...Array(8)].map((_, i) => (
                  <motion.span
                    key={i}
                    aria-hidden
                    initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    animate={{
                      opacity: 0,
                      x: Math.cos((i / 8) * Math.PI * 2) * 72,
                      y: Math.sin((i / 8) * Math.PI * 2) * 72 - 30,
                      scale: 0.4,
                    }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className={`absolute h-2.5 w-2.5 rounded-full ${i % 2 ? "bg-amber-400" : "bg-violet-500"}`}
                  />
                ))}
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="text-xl font-extrabold text-zinc-900"
                >
                  {mode === "register" ? "Account তৈরি হয়েছে! 🎉" : "Login হয়েছে! 🎉"}
                </motion.p>
                <Spinner size="sm" label="নিয়ে যাচ্ছি…" />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            key={shake}
            animate={shake ? { x: [0, -9, 9, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.div variants={container} initial="hidden" animate="show">
              <motion.h1 variants={item} className="text-2xl font-extrabold text-zinc-900 sm:text-[1.7rem]">
                {mode === "register" ? "Account তৈরি করুন" : "Login করুন"}
              </motion.h1>
              <motion.p variants={item} className="mt-1 text-sm text-zinc-500">
                {mode === "register"
                  ? "নিচের তথ্য দিয়ে শুরু করুন — একদম ফ্রি।"
                  : "Email আর password দিয়ে ঢুকুন।"}
              </motion.p>

              <motion.div variants={item}>
                {GOOGLE_CLIENT_ID ? (
                  <motion.a
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    href={`${API_URL}/api/auth/google`}
                    onClick={() => {
                      setGoogleBusy(true);
                      if (nextPath) sessionStorage.setItem("chahida-next", nextPath);
                    }}
                    className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#E4E4E7] bg-white py-3.5 text-sm font-semibold text-zinc-800 shadow-sm transition-shadow hover:shadow-md hover:shadow-violet-100"
                  >
                    {googleBusy ? <Spinner size="sm" /> : <GoogleIcon />}{" "}
                    {googleBusy ? "Google-এ যাচ্ছে…" : "Continue with Google"}
                  </motion.a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Google login setup বাকি — NEXT_PUBLIC_GOOGLE_CLIENT_ID বসালে চালু হবে"
                    className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-2xl border border-[#E4E4E7] bg-zinc-50 py-3.5 text-sm font-semibold text-zinc-500"
                  >
                    <GoogleIcon /> Continue with Google
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                      demo — setup বাকি
                    </span>
                  </button>
                )}
                {googleError && (
                  <motion.p
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                  >
                    {googleError}
                  </motion.p>
                )}
              </motion.div>

              <motion.div variants={item} className="my-5 flex items-center gap-3 text-xs font-medium text-zinc-400">
                <span className="flex-1 border-t border-zinc-200" /> অথবা email দিয়ে{" "}
                <span className="flex-1 border-t border-zinc-200" />
              </motion.div>

              <form onSubmit={submit} className="space-y-3.5">
                {mode === "register" && (
                  <>
                    <motion.div variants={item} className={inputWrap}>
                      <FiUser className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                      <input className={inputCls} placeholder="আপনার নাম" value={form.name} onChange={set("name")} required />
                    </motion.div>
                    <motion.div variants={item} className={inputWrap}>
                      <FiPhone className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                      <input className={inputCls} placeholder="Phone (optional)" value={form.phone} onChange={set("phone")} />
                    </motion.div>
                    <motion.div variants={item} className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
                      {[
                        { value: "CUSTOMER", label: "Customer", sub: "কেনাকাটা করব", emoji: "🛒" },
                        { value: "SELLER", label: "Seller", sub: "পণ্য বিক্রি করব", emoji: "🏪" },
                      ].map((r) => (
                        <motion.button
                          key={r.value}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setForm({ ...form, role: r.value })}
                          aria-checked={form.role === r.value}
                          role="radio"
                          className={`rounded-2xl border-2 px-3 py-3 text-left transition-all duration-200 ${
                            form.role === r.value
                              ? "border-[#7C3AED] bg-violet-50 shadow-md shadow-violet-100"
                              : "border-[#E4E4E7] bg-white hover:border-violet-300"
                          }`}
                        >
                          <span className="text-lg">{r.emoji}</span>
                          <span className="block text-sm font-bold text-zinc-900">{r.label}</span>
                          <span className="block text-xs text-zinc-500">{r.sub}</span>
                        </motion.button>
                      ))}
                    </motion.div>
                  </>
                )}
                <motion.div variants={item} className={inputWrap}>
                  <FiMail className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                  <input
                    className={inputCls}
                    type="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={set("email")}
                    required
                  />
                </motion.div>
                <motion.div variants={item} className={inputWrap}>
                  <FiLock className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                  <input
                    className={inputCls}
                    type={showPassword ? "text" : "password"}
                    placeholder="Password (কমপক্ষে ৬ অক্ষর)"
                    value={form.password}
                    onChange={set("password")}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Password লুকান" : "Password দেখুন"}
                    className="shrink-0 rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-violet-50 hover:text-[#7C3AED]"
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </motion.div>
                <motion.button
                  variants={item}
                  whileHover={busy ? undefined : { y: -2, scale: 1.01 }}
                  whileTap={busy ? undefined : { scale: 0.98 }}
                  disabled={busy}
                  className="w-full rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#D97706] py-3.5 font-bold text-white shadow-lg shadow-violet-200 transition-shadow hover:shadow-xl hover:shadow-violet-300 disabled:opacity-70"
                >
                  {busy ? (
                    <span className="inline-flex items-center gap-2">
                      <ButtonSpinner /> অপেক্ষা করুন…
                    </span>
                  ) : mode === "register" ? (
                    "Register করুন ✨"
                  ) : (
                    "Login করুন ✨"
                  )}
                </motion.button>
              </form>

              {mode === "login" && (
                <motion.p variants={item} className="mt-4 rounded-xl bg-violet-50 px-3.5 py-2.5 text-xs text-zinc-600">
                  Demo admin: <span className="mono font-semibold">admin@chahida.local</span> /{" "}
                  <span className="mono font-semibold">Admin1234</span> (demo only)
                </motion.p>
              )}
              <motion.p variants={item} className="mt-5 text-center text-sm text-zinc-500">
                {mode === "register" ? (
                  <>
                    আগেই account আছে?{" "}
                    <Link
                      href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
                      className="font-bold text-[#7C3AED] transition-colors hover:text-[#D97706]"
                    >
                      Login করুন
                    </Link>
                  </>
                ) : (
                  <>
                    নতুন এখানে?{" "}
                    <Link
                      href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
                      className="font-bold text-[#7C3AED] transition-colors hover:text-[#D97706]"
                    >
                      Account তৈরি করুন
                    </Link>
                  </>
                )}
              </motion.p>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
