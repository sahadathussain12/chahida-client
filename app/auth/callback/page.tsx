"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { API_URL } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/spinner";

// Landing page after Google login. The server redirects here with our JWT
// in the URL fragment (#token=...). We verify it via /api/auth/me, save the
// session, clear the fragment from the address bar, and go to the right home.
export default function AuthCallbackPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    // Remove the token from the visible URL/history right away.
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setFailed(true);
      return;
    }
    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("invalid token");
        const data = await res.json();
        login(token, data.user);
        toast.success("Google দিয়ে login হয়েছে! স্বাগতম 🎉");
        const savedNext = sessionStorage.getItem("chahida-next") || "";
        sessionStorage.removeItem("chahida-next");
        router.replace(
          /^\/product\/[a-z0-9-]+$/i.test(savedNext)
            ? savedNext
            : data.user.role === "ADMIN"
            ? "/dashboard/admin"
            : data.user.role === "SELLER"
              ? "/dashboard/seller"
              : "/",
        );
      })
      .catch(() => setFailed(true));
  }, [login, router]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      {failed ? (
        <>
          <p className="text-red-700">Google login সম্পূর্ণ হয়নি।</p>
          <a href="/login" className="mt-4 inline-block text-[#D97706] font-semibold">
            আবার login করুন
          </a>
        </>
      ) : (
        <Spinner size="lg" label="Google login হচ্ছে, অপেক্ষা করুন…" />
      )}
    </div>
  );
}
