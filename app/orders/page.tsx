"use client";
import { apiFetch } from "@/lib/api";
import Link from "next/link";
import { fmt } from "@/lib/data";
import { useStore } from "@/components/store";
import { toast } from "react-toastify";
import { useState } from "react";
import { Spinner, ButtonSpinner } from "@/components/spinner";
const badge = (s: string) =>
  s === "PAID" || s === "DELIVERED"
    ? "bg-emerald-50 text-[#10B981]"
    : s === "UNPAID" || s === "PENDING"
      ? "bg-amber-50 text-[#F59E0B]"
      : "bg-zinc-100 text-zinc-700";
const STEPS = [
  { key: "PENDING", label: "Order received", icon: "🧾" },
  { key: "CONFIRMED", label: "Confirmed", icon: "✅" },
  { key: "SHIPPED", label: "Shipped", icon: "🚚" },
  { key: "DELIVERED", label: "Delivered", icon: "🎉" },
];
function Timeline({ status }: { status: string }) {
  if (status === "CANCELLED")
    return <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">❌ This order has been cancelled</p>;
  const at = Math.max(0, STEPS.findIndex((x) => x.key === status));
  return (
    <ol className="mt-4 flex items-start" aria-label={`Order status: ${status}`}>
      {STEPS.map((step, i) => (
        <li key={step.key} className="relative flex flex-1 flex-col items-center text-center">
          {i > 0 && <span className={`absolute right-1/2 top-4 h-1 w-full rounded ${i <= at ? "bg-gradient-to-r from-violet-500 to-amber-500" : "bg-zinc-200"}`} />}
          <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full text-sm ring-2 ring-white ${i <= at ? "bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow" : "bg-zinc-100 text-zinc-400"}`}>{step.icon}</span>
          <span className={`mt-1.5 px-0.5 text-[10px] font-semibold leading-tight sm:text-[11px] ${i <= at ? "text-violet-700" : "text-zinc-400"}`}>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
export default function Orders() {
  const [trackNo, setTrackNo] = useState("");
  const [tracked, setTracked] = useState<any>(null);
  const [tracking, setTracking] = useState(false);
  const track = async (e: React.FormEvent) => {
    e.preventDefault();
    const no = trackNo.trim();
    if (!no) return;
    setTracking(true); setTracked(null);
    try {
      setTracked(await apiFetch(`/api/orders/track/${encodeURIComponent(no)}`));
    } catch {
      toast.error("This order number was not found");
    } finally { setTracking(false); }
  };
  const { ready, orders, updateOrder, notify } = useStore();
  const [paying, setPaying] = useState<string | null>(null);
  const payNow = async (orderNumber: string, method: string) => {
    setPaying(orderNumber);
    // Card orders go to Stripe's hosted checkout; webhook marks them PAID.
    if (method === "STRIPE" || method === "CARD") {
      try {
        const d = await apiFetch("/api/payments/stripe/create-session", {
          method: "POST",
          body: JSON.stringify({ orderNumber }),
        });
        if (d.url) {
          window.location.href = d.url;
          return;
        }
        throw new Error("Stripe did not return a checkout link");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Stripe checkout failed");
      } finally {
        setPaying(null);
      }
      return;
    }
    // Other methods preview: simulates the server webhook confirming payment.
    try {
      const data = await apiFetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          method,
          transactionId: "TXN-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
          idempotencyKey: orderNumber + "-pay",
        }),
      });
      updateOrder(orderNumber, {
        paymentStatus: "PAID",
        orderStatus: "CONFIRMED",
        transactionId: data.transactionId,
      });
      notify("Payment complete ✅", `${orderNumber} is now PAID. You will find the memo in Vault.`);
      toast.success("Payment successful (preview webhook) ✅");
    } catch {
      toast.error("Payment failed, please try again");
    } finally {
      setPaying(null);
    }
  };
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">My Orders 📦</h1>
      <form onSubmit={track} className="mt-5 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-violet-100">
        <p className="text-sm font-bold">🔎 Order Tracking — search by order number</p>
        <div className="mt-2.5 flex gap-2">
          <input value={trackNo} onChange={(e) => setTrackNo(e.target.value)} placeholder="e.g. CHD-123456" className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-violet-50/50 px-4 py-2.5 text-sm outline-none focus:border-violet-400 focus:bg-white" />
          <button disabled={tracking || !trackNo.trim()} className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow disabled:opacity-50">
            {tracking ? <ButtonSpinner /> : "🔎"} Track
          </button>
        </div>
        {tracked && (
          <div className="mt-3">
            <p className="text-sm"><span className="mono font-bold">{tracked.orderNumber}</span> • {tracked.itemCount} items • <b className="text-amber-600">{fmt(tracked.totalAmount)}</b> • {tracked.paymentMethod} ({tracked.paymentStatus})</p>
            <Timeline status={tracked.orderStatus} />
          </div>
        )}
      </form>
      {!ready && <div className="mt-10"><Spinner size="lg" label="Loading orders…" /></div>}
      {ready && orders.length === 0 && (
        <p className="text-zinc-400 mt-6">
          No orders yet.{" "}
          <Link href="/" className="text-[#D97706]">
            Start shopping →
          </Link>
        </p>
      )}
      <div className="space-y-4 mt-6">
        {orders.map((o) => (
          <div key={o.orderNumber} className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono font-bold">{o.orderNumber}</span>
              <span
                className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${badge(o.orderStatus)}`}
              >
                {o.orderStatus}
              </span>
              <span
                className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${badge(o.paymentStatus)}`}
              >
                {o.paymentStatus}
              </span>
              <span className="text-xs text-zinc-500 ml-auto">
                {new Date(o.createdAt).toLocaleString("bn-BD")}
              </span>
            </div>
            <Timeline status={o.orderStatus} />
            <div className="text-sm mt-3 space-y-1">
              {o.items.map((i) => (
                <p key={i.id} className="flex justify-between">
                  <span>
                    {i.title} × {i.qty}
                    {i.warrantyMonths > 0 && (
                      <span className="text-[#10B981]"> 🛡{i.warrantyMonths} months</span>
                    )}
                  </span>
                  <span>{fmt(i.price * i.qty)}</span>
                </p>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200 mt-3 pt-3 text-sm">
              <span className="text-zinc-400">
                {o.paymentMethod} • delivery {fmt(o.shippingFee)}
              </span>
              <span className="font-extrabold text-[#D97706]">{fmt(o.totalAmount)}</span>
              {o.transactionId && (
                <span className="mono text-[11px] text-zinc-500">{o.transactionId}</span>
              )}
              {o.paymentStatus === "UNPAID" && o.paymentMethod !== "COD" && (
                <button
                  onClick={() => payNow(o.orderNumber, o.paymentMethod)}
                  disabled={paying === o.orderNumber}
                  className="ml-auto bg-gradient-to-r from-[#7C3AED] to-[#D97706] text-white rounded-xl px-4 py-2 font-bold disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {paying === o.orderNumber ? <><ButtonSpinner /> Processing payment…</> : "Pay Now 💳"}
                </button>
              )}
              {o.paymentMethod === "COD" && o.paymentStatus !== "PAID" && (
                <span className="ml-auto flex items-center gap-3">
                  <span className="text-[#F59E0B] font-semibold">Pay on delivery 💵</span>
                  <Link href="/dashboard/vault" className="text-[#10B981] font-semibold">
                    Memo & warranty →
                  </Link>
                </span>
              )}
              {o.paymentStatus === "PAID" && (
                <Link href="/dashboard/vault" className="ml-auto text-[#10B981] font-semibold">
                  View memo & warranty →
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
