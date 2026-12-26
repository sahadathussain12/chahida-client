"use client";
import Link from "next/link";
import { fmt } from "@/lib/data";
import { useStore } from "@/components/store";
import { Spinner } from "@/components/spinner";
export default function Vault() {
  const { ready, orders } = useStore();
  // Memo + warranty for PAID orders and Cash-on-Delivery orders (COD is
  // collected at delivery, so it may never flip to PAID in the preview —
  // the customer still needs the memo and warranty countdown).
  const paid = orders.filter(
    (o) => o.paymentStatus === "PAID" || o.paymentMethod === "COD",
  );
  const warranties = paid.flatMap((o) =>
    o.items
      .filter((i) => i.warrantyMonths > 0)
      .map((i) => {
        const start = new Date(o.createdAt);
        const end = new Date(start);
        end.setMonth(end.getMonth() + i.warrantyMonths);
        const days = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
        return { ...i, orderNumber: o.orderNumber, start, end, days };
      }),
  );
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Digital Warranty Vault 🛡</h1>
      <p className="text-zinc-400 text-sm mt-2">
        Your digital memos and warranty expiry dates — kept here even if you lose the paper. n8n will send a
        reminder 7 days before expiry.
      </p>
      {!ready && <div className="mt-10"><Spinner size="lg" label="Loading Vault…" /></div>}
      {ready && paid.length === 0 && (
        <p className="text-zinc-400 mt-8">
          A memo will be created here for PAID or Cash on Delivery orders.{" "}
          <Link href="/orders" className="text-[#D97706]">
            My Orders →
          </Link>
        </p>
      )}
      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {warranties.map((w, i) => (
          <div key={i} className="bg-[#FFFFFF] border border-emerald-200 rounded-2xl p-5">
            <p className="font-bold">{w.title}</p>
            <p className="mono text-xs text-zinc-500 mt-0.5">{w.orderNumber}</p>
            <div className="text-sm mt-3 space-y-1 text-zinc-700">
              <p>Purchase date: {w.start.toLocaleDateString("en-GB")}</p>
              <p>Warranty ends: {w.end.toLocaleDateString("en-GB")}</p>
            </div>
            <p className="mt-3 inline-block bg-emerald-50 text-[#10B981] font-bold text-sm rounded-full px-3 py-1.5">
              ⏳ {w.days} days left
            </p>
          </div>
        ))}
      </div>
      {paid.map((o) => (
        <div
          key={o.orderNumber}
          className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5 mt-4"
        >
          <div className="flex justify-between">
            <p className="font-bold">
              🧾 Digital Memo <span className="mono text-sm">{o.orderNumber}</span>
            </p>
            <button
              onClick={() => window.print()}
              className="text-sm bg-zinc-100 rounded-lg px-3 py-1.5"
            >
              Print / PDF
            </button>
          </div>
          <div className="text-sm mt-3 space-y-1">
            {o.items.map((i) => (
              <p key={i.id} className="flex justify-between">
                <span>
                  {i.title} × {i.qty}
                </span>
                <span>{fmt(i.price * i.qty)}</span>
              </p>
            ))}
            <p className="flex justify-between text-zinc-400">
              <span>Delivery</span>
              <span>{fmt(o.shippingFee)}</span>
            </p>
            <p className="flex justify-between font-extrabold border-t border-zinc-200 pt-2">
              <span>Total ({o.paymentMethod})</span>
              <span className="text-[#10B981]">
                {fmt(o.totalAmount)}{" "}
                {o.paymentStatus === "PAID" ? "PAID ✓" : "Pay on delivery 💵"}
              </span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
