"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FiStar, FiTrash2 } from "react-icons/fi";
import { apiFetch } from "@/lib/api";
import { useAuth } from "./auth-provider";
import { Spinner, ButtonSpinner } from "./spinner";

// ⭐ Product reviews — login user review dite parbe (details page login-only),
// list + average rating server theke ashe. Server offline hole honest message.
interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

function Stars({ value, onPick }: { value: number; onPick?: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="flex gap-0.5" role={onPick ? "radiogroup" : undefined} aria-label={`${value} star`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onPick}
          onClick={() => onPick?.(n)}
          onMouseEnter={() => onPick && setHover(n)}
          onMouseLeave={() => setHover(0)}
          aria-label={`${n} star`}
          className={`${onPick ? "cursor-pointer transition hover:scale-125" : "cursor-default"} ${
            n <= (hover || value) ? "text-amber-400" : "text-zinc-300"
          }`}
        >
          <FiStar size={onPick ? 26 : 15} fill={n <= (hover || value) ? "currentColor" : "none"} />
        </button>
      ))}
    </span>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [average, setAverage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await apiFetch(`/api/reviews/${productId}`);
      setReviews(d.reviews ?? []);
      setAverage(d.average ?? 0);
      setOffline(false);
      const mine = (d.reviews ?? []).find((r: Review) => r.userId === user?.id);
      if (mine) { setRating(mine.rating); setComment(mine.comment); }
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, [productId, user?.id]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) return toast.error("Write at least 3 characters");
    setSending(true);
    try {
      await apiFetch(`/api/reviews/${productId}`, {
        method: "POST",
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      toast.success("Review submitted ⭐ Thank you!");
      await load();
    } catch (err: any) {
      toast.error(err?.message || "Could not save your review, please try again");
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    try {
      await apiFetch(`/api/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted");
      setComment("");
      await load();
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold">Customer Reviews ⭐</h2>
        {reviews.length > 0 && (
          <span className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-700 ring-1 ring-amber-200">
            <Stars value={Math.round(average)} /> {average.toFixed(1)} ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
          </span>
        )}
      </div>

      {/* Review form (login user) */}
      <form onSubmit={submit} className="mt-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-violet-100 sm:p-5">
        <p className="text-sm font-bold">Write your review{user ? `, ${user.name}` : ""}</p>
        <div className="mt-2"><Stars value={rating} onPick={setRating} /></div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="How was the product? Write your review…"
          className="mt-3 w-full rounded-2xl border border-zinc-200 bg-violet-50/50 px-3.5 py-2.5 text-sm outline-none transition focus:border-violet-400 focus:bg-white"
        />
        <button
          disabled={sending}
          className="mt-3 flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/20 transition hover:scale-[1.03] active:scale-95 disabled:opacity-50"
        >
          {sending ? <ButtonSpinner /> : "⭐"} Submit Review
        </button>
        <p className="mt-2 text-[11px] text-zinc-400">You can have one review per product — submitting again will update your previous one.</p>
      </form>

      {/* List */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-zinc-500"><Spinner size="sm" /> Loading reviews…</p>
        ) : offline ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Cannot connect to the server, so reviews cannot be shown. Please try again once the server is running.
          </p>
        ) : reviews.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-zinc-500 ring-1 ring-violet-100">
            No reviews yet. Be the first to review! ⭐
          </p>
        ) : (
          reviews.map((r) => (
            <article key={r.id} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-violet-100">
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-amber-500 text-sm font-extrabold text-white">
                  {r.userName.trim().charAt(0).toUpperCase() || "C"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{r.userName}</p>
                  <p className="text-[11px] text-zinc-400">
                    {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
                <Stars value={r.rating} />
                {(user?.id === r.userId || user?.role === "ADMIN") && (
                  <button onClick={() => remove(r.id)} title="Review delete" className="rounded-full p-2 text-zinc-400 transition hover:bg-red-50 hover:text-red-500">
                    <FiTrash2 size={15} />
                  </button>
                )}
              </div>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-700">{r.comment}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
