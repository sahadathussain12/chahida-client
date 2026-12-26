"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaGoogle } from "react-icons/fa";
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

const inputCls =
  "w-full rounded-xl bg-white/80 border border-[#E4E4E7] px-4 py-3 text-sm outline-none focus:border-[#7C3AED] placeholder:text-zinc-500";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [nextPath, setNextPath] = useState("");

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
      toast.success(mode === "register" ? "Account তৈরি হয়েছে! স্বাগতম 🎉" : "Login হয়েছে! স্বাগতম 🎉");
      router.push(
        nextPath ||
          (data.user.role === "ADMIN"
          ? "/dashboard/admin"
          : data.user.role === "SELLER"
            ? "/dashboard/seller"
            : "/"),
      );
    } catch (err) {
      toast.error(
        err instanceof TypeError
          ? "Server চলছে না — আগে chahida-server চালু করুন (npm run dev)"
          : err instanceof Error
            ? err.message
            : "Something went wrong",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-3xl p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">
          {mode === "register" ? "Account তৈরি করুন" : "Login করুন"}
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          চাহিদা — প্রতিদিনের চাহিদা, এক ঠিকানায়।
        </p>

        {GOOGLE_CLIENT_ID ? (
          <a
            href={`${API_URL}/api/auth/google`}
            onClick={() => {
              setGoogleBusy(true);
              if (nextPath) sessionStorage.setItem("chahida-next", nextPath);
            }}
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white py-3 text-sm font-semibold hover:border-[#7C3AED] transition-colors"
          >
            {googleBusy ? <Spinner size="sm" /> : <FaGoogle />} {googleBusy ? "Google-এ যাচ্ছে…" : "Continue with Google"}
          </a>
        ) : (
          <button
            type="button"
            disabled
            title="Google login setup বাকি — NEXT_PUBLIC_GOOGLE_CLIENT_ID বসালে চালু হবে"
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-zinc-100/70 py-3 text-sm font-semibold text-zinc-500 cursor-not-allowed"
          >
            <FaGoogle /> Continue with Google
            <span className="text-[11px] rounded-full bg-zinc-100 px-2 py-0.5">
              demo — setup বাকি
            </span>
          </button>
        )}
        {googleError && (
          <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-700">
            {googleError}
          </p>
        )}

        <div className="flex items-center gap-3 my-5 text-xs text-zinc-500">
          <span className="flex-1 border-t border-zinc-200" /> অথবা email দিয়ে{" "}
          <span className="flex-1 border-t border-zinc-200" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <>
              <input className={inputCls} placeholder="আপনার নাম" value={form.name} onChange={set("name")} required />
              <input className={inputCls} placeholder="Phone (optional)" value={form.phone} onChange={set("phone")} />
              <select className={inputCls} value={form.role} onChange={set("role")} aria-label="Account type">
                <option value="CUSTOMER">Customer — কেনাকাটা করব</option>
                <option value="SELLER">Seller — পণ্য বিক্রি করব</option>
              </select>
            </>
          )}
          <input
            className={inputCls}
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={set("email")}
            required
          />
          <input
            className={inputCls}
            type="password"
            placeholder="Password (কমপক্ষে ৬ অক্ষর)"
            value={form.password}
            onChange={set("password")}
            required
            minLength={6}
          />
          <button
            disabled={busy}
            className="w-full rounded-xl py-3 font-bold bg-gradient-to-r from-[#7C3AED] to-[#D97706] disabled:opacity-60"
          >
            {busy ? <span className="inline-flex items-center gap-2"><ButtonSpinner /> অপেক্ষা করুন…</span> : mode === "register" ? "Register" : "Login"}
          </button>
        </form>

        {mode === "login" && (
          <p className="mt-4 text-xs text-zinc-500">
            Demo admin: <span className="mono">admin@chahida.local</span> /{" "}
            <span className="mono">Admin1234</span> (demo only)
          </p>
        )}
        <p className="mt-4 text-sm text-zinc-400">
          {mode === "register" ? (
            <>
              আগেই account আছে?{" "}
              <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className="text-[#D97706] font-semibold">Login করুন</Link>
            </>
          ) : (
            <>
              নতুন এখানে?{" "}
              <Link href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"} className="text-[#D97706] font-semibold">Account তৈরি করুন</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
