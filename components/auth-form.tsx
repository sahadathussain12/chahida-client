"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

// Google login (Google Identity Services): when NEXT_PUBLIC_GOOGLE_CLIENT_ID
// is set, Google's own button renders here; Google returns an ID token
// (credential) which we POST to the server, and the server verifies its
// audience against GOOGLE_CLIENT_ID. Only the Client ID is needed — no
// client secret. Google Cloud Console needs Authorized JavaScript origin
// http://localhost:3100 (+ the deployed client origin).
// Without the env, an honest disabled button shows — no fake Google login.
const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured:
    "Google login is not set up yet — add the Google Client ID to the server/client env.",
  google_cancelled: "Google login was cancelled.",
  google_failed: "Google login failed, please try again.",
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
  "min-w-0 w-full bg-transparent py-3.5 text-base text-zinc-900 outline-none placeholder:text-zinc-400 sm:text-sm";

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
  const googleButtonRef = useRef<HTMLDivElement>(null);
  // Latest values for the Google callback (registered once with GIS).
  const googleCtxRef = useRef({ login, router, nextPath });
  googleCtxRef.current = { login, router, nextPath };

  // The server bounces failed Google logins back to /login?error=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    if (error && GOOGLE_ERRORS[error]) setGoogleError(GOOGLE_ERRORS[error]);
    // Safe return path only (internal product pages), never an open redirect.
    const next = params.get("next") || "";
    if (/^\/product\/[a-z0-9-]+$/i.test(next)) setNextPath(next);
  }, []);

  // Load Google Identity Services and render Google's button.
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;

    async function onCredential(response: { credential?: string }) {
      if (!response.credential) {
        setGoogleError(GOOGLE_ERRORS.google_failed);
        return;
      }
      setGoogleBusy(true);
      setGoogleError("");
      try {
        const res = await fetch(`${API_URL}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential: response.credential }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || GOOGLE_ERRORS.google_failed);
        const { login: doLogin, router: nav, nextPath: next } = googleCtxRef.current;
        doLogin(data.token, data.user);
        toast.success("Logged in with Google! Welcome 🎉");
        nav.push(
          next ||
            (data.user.role === "ADMIN"
              ? "/dashboard/admin"
              : data.user.role === "SELLER"
                ? "/dashboard/seller"
                : "/"),
        );
      } catch (err) {
        setGoogleError(
          err instanceof TypeError
            ? "The server is not running — start chahida-server first (npm run dev)"
            : err instanceof Error
              ? err.message
              : GOOGLE_ERRORS.google_failed,
        );
        setGoogleBusy(false);
      }
    }

    function renderGoogleButton() {
      if (cancelled || !window.google || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: onCredential,
      });
      googleButtonRef.current.innerHTML = "";
      // Full form width (capped at Google's 400px max) so the button lines
      // up with the email inputs on mobile instead of floating narrow.
      const w = Math.max(240, Math.min(400, googleButtonRef.current.clientWidth || 320));
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        logo_alignment: "center",
        width: w,
      });
    }

    let lastW = 0;
    const onResize = () => {
      const w = googleButtonRef.current?.clientWidth || 0;
      if (Math.abs(w - lastW) > 24) { lastW = w; renderGoogleButton(); }
    };
    window.addEventListener("resize", onResize);
    if (window.google) {
      renderGoogleButton();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = renderGoogleButton;
      script.onerror = () => {
        if (!cancelled) setGoogleError("Google login could not load — check your internet.");
      };
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
    };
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
      toast.success(mode === "register" ? "Account created! Welcome 🎉" : "Logged in! Welcome 🎉");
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
          ? "The server is not running — start chahida-server first (npm run dev)"
          : err instanceof Error
            ? err.message
            : "Something went wrong",
      );
      setBusy(false);
    }
  }

  const features = [
    { Icon: FiShoppingBag, text: "Products in 8 categories, all in one place" },
    { Icon: FiTruck, text: "Cash on Delivery nationwide" },
    { Icon: FiShield, text: "Digital Warranty Vault — never lose a memo" },
  ];

  return (
    <div className="relative overflow-hidden px-3 py-6 sm:px-4 sm:py-14">
      {/* Floating background shapes */}
      <FloatShape className="left-[6%] top-10 h-24 w-24 bg-violet-300/30 blur-xl" />
      <FloatShape className="right-[8%] top-24 h-32 w-32 bg-amber-300/30 blur-2xl" delay={1.2} duration={9} />
      <FloatShape className="bottom-8 left-[16%] h-16 w-16 bg-violet-400/20 blur-lg" delay={0.6} duration={8} />
      <FloatShape className="bottom-16 right-[14%] h-10 w-10 border-2 border-violet-300/50" delay={1.8} duration={6} />

      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white bg-white shadow-[0_24px_70px_-20px_rgba(124,58,237,0.35)] sm:rounded-[2rem] md:grid-cols-[1fr_1.15fr]"
      >
        {/* Side panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#7C3AED] via-[#8B5CF6] to-[#D97706] px-5 py-5 text-white sm:px-9 sm:py-8 md:py-12">
          <FloatShape className="-right-8 -top-8 h-36 w-36 bg-white/15 blur-md" duration={8} />
          <FloatShape className="-bottom-10 -left-6 h-32 w-32 bg-white/10 blur-md" delay={1} duration={10} />
          <FloatShape className="right-10 top-1/2 h-8 w-8 border-2 border-white/40" delay={0.4} duration={6} />
          <motion.div variants={container} initial="hidden" animate="show" className="relative">
            <motion.p variants={item} className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              <span className="text-amber-200">Chahida</span>
            </motion.p>
            <motion.p variants={item} className="mt-2 text-sm leading-relaxed text-violet-100">
              Your daily needs, one address.
              <br />
              {mode === "register"
                ? "Create your account in a minute and start shopping."
                : "Welcome back! Log in and keep shopping."}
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
        <div className="relative px-5 py-6 sm:px-9 sm:py-8 md:py-10">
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
                  {mode === "register" ? "Account created! 🎉" : "Logged in! 🎉"}
                </motion.p>
                <Spinner size="sm" label="Taking you there…" />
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
                {mode === "register" ? "Create your account" : "Log in"}
              </motion.h1>
              <motion.p variants={item} className="mt-1 text-sm text-zinc-500">
                {mode === "register"
                  ? "Get started with the details below — completely free."
                  : "Log in with your email and password."}
              </motion.p>

              <motion.div variants={item}>
                {GOOGLE_CLIENT_ID ? (
                  <div className="mt-6">
                    {/* Google renders its official button inside this div. */}
                    <div ref={googleButtonRef} className="flex min-h-[44px] w-full justify-center overflow-hidden [&_iframe]:max-w-full" />
                    {googleBusy && (
                      <p className="mt-2 flex items-center justify-center gap-2 text-sm text-zinc-500">
                        <Spinner size="sm" /> Logging in with Google…
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Google login setup pending — add NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable it"
                    className="mt-6 flex min-h-[44px] w-full flex-wrap cursor-not-allowed items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-[#E4E4E7] bg-zinc-50 px-4 py-3 text-center text-sm font-semibold text-zinc-500"
                  >
                    <GoogleIcon /> Continue with Google
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                      demo — setup pending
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
                <span className="flex-1 border-t border-zinc-200" /> or with email{" "}
                <span className="flex-1 border-t border-zinc-200" />
              </motion.div>

              <form onSubmit={submit} className="space-y-3.5">
                {mode === "register" && (
                  <>
                    <motion.div variants={item} className={inputWrap}>
                      <FiUser className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                      <input className={inputCls} placeholder="Your name" autoComplete="name" value={form.name} onChange={set("name")} required />
                    </motion.div>
                    <motion.div variants={item} className={inputWrap}>
                      <FiPhone className="shrink-0 text-zinc-400 transition-colors group-focus-within:text-[#7C3AED]" size={18} />
                      <input className={inputCls} placeholder="Phone (optional)" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} />
                    </motion.div>
                    <motion.div variants={item} className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
                      {[
                        { value: "CUSTOMER", label: "Customer", sub: "I want to shop", emoji: "🛒" },
                        { value: "SELLER", label: "Seller", sub: "I want to sell products", emoji: "🏪" },
                      ].map((r) => (
                        <motion.button
                          key={r.value}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setForm({ ...form, role: r.value })}
                          aria-checked={form.role === r.value}
                          role="radio"
                          className={`min-h-[76px] rounded-2xl border-2 px-3 py-3 text-left transition-all duration-200 ${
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
                    inputMode="email"
                    autoComplete="email"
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
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    placeholder="Password (at least 6 characters)"
                    value={form.password}
                    onChange={set("password")}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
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
                  className="min-h-[52px] w-full rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#D97706] py-3.5 font-bold text-white shadow-lg shadow-violet-200 transition-shadow hover:shadow-xl hover:shadow-violet-300 disabled:opacity-70"
                >
                  {busy ? (
                    <span className="inline-flex items-center gap-2">
                      <ButtonSpinner /> Please wait…
                    </span>
                  ) : mode === "register" ? (
                    "Register ✨"
                  ) : (
                    "Log in ✨"
                  )}
                </motion.button>
              </form>
              <motion.p variants={item} className="mt-5 text-center text-sm text-zinc-500">
                {mode === "register" ? (
                  <>
                    Already have an account?{" "}
                    <Link
                      href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
                      className="font-bold text-[#7C3AED] transition-colors hover:text-[#D97706]"
                    >
                      Log in
                    </Link>
                  </>
                ) : (
                  <>
                    New here?{" "}
                    <Link
                      href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
                      className="font-bold text-[#7C3AED] transition-colors hover:text-[#D97706]"
                    >
                      Create an account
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
