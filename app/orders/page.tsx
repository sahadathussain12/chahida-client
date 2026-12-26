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
export default function Orders() {
  const { ready, orders, updateOrder, notify } = useStore();
  const [paying, setPaying] = useState<string | null>(null);
  const payNow = async (orderNumber: string, method: string) => {
    setPaying(orderNumber);
    // Preview: simulates the server webhook confirming payment (idempotent).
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
      notify("পেমেন্ট সম্পন্ন ✅", `${orderNumber} PAID হয়ে গেছে। মেমো Vault-এ পাবেন।`);
      toast.success("পেমেন্ট সফল (preview webhook) ✅");
    } catch {
      toast.error("পেমেন্ট ব্যর্থ, আবার চেষ্টা করুন");
    } finally {
      setPaying(null);
    }
  };
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">My Orders 📦</h1>
      {!ready && <div className="mt-10"><Spinner size="lg" label="অর্ডার লোড হচ্ছে…" /></div>}
      {ready && orders.length === 0 && (
        <p className="text-zinc-400 mt-6">
          এখনো অর্ডার নেই।{" "}
          <Link href="/" className="text-[#D97706]">
            কেনাকাটা শুরু করুন →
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
            <div className="text-sm mt-3 space-y-1">
              {o.items.map((i) => (
                <p key={i.id} className="flex justify-between">
                  <span>
                    {i.title} × {i.qty}
                    {i.warrantyMonths > 0 && (
                      <span className="text-[#10B981]"> 🛡{i.warrantyMonths}মাস</span>
                    )}
                  </span>
                  <span>{fmt(i.price * i.qty)}</span>
                </p>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-zinc-200 mt-3 pt-3 text-sm">
              <span className="text-zinc-400">
                {o.paymentMethod} • ডেলিভারি {fmt(o.shippingFee)}
              </span>
              <span className="font-extrabold text-[#D97706]">{fmt(o.totalAmount)}</span>
              {o.transactionId && (
                <span className="mono text-[11px] text-zinc-500">{o.transactionId}</span>
              )}
              {o.paymentStatus === "UNPAID" && o.paymentMethod !== "COD" && (
                <button
                  onClick={() => payNow(o.orderNumber, o.paymentMethod)}
                  disabled={paying === o.orderNumber}
                  className="ml-auto bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-xl px-4 py-2 font-bold disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {paying === o.orderNumber ? <><ButtonSpinner /> পেমেন্ট হচ্ছে…</> : "Pay Now 💳"}
                </button>
              )}
              {o.paymentMethod === "COD" && o.paymentStatus !== "PAID" && (
                <span className="ml-auto flex items-center gap-3">
                  <span className="text-[#F59E0B] font-semibold">ডেলিভারিতে টাকা দিন 💵</span>
                  <Link href="/dashboard/vault" className="text-[#10B981] font-semibold">
                    মেমো ও ওয়ারেন্টি →
                  </Link>
                </span>
              )}
              {o.paymentStatus === "PAID" && (
                <Link href="/dashboard/vault" className="ml-auto text-[#10B981] font-semibold">
                  মেমো ও ওয়ারেন্টি দেখুন →
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
