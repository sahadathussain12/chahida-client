"use client";
import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { fmt, priceOf, Order } from "@/lib/data";
import {
  Coupon,
  DeliveryZone,
  SEED_COUPONS,
  SEED_ZONES,
  deliveryCharge,
  validateCouponLocal,
} from "@/lib/commerce";
import { useStore } from "@/components/store";
import { Spinner, ButtonSpinner } from "@/components/spinner";
import { toast } from "react-toastify";
const METHODS = [
  { id: "BKASH", name: "bKash", emoji: "🩷", note: "মোবাইল ব্যাংকিং" },
  { id: "NAGAD", name: "Nagad", emoji: "🟠", note: "মোবাইল ব্যাংকিং" },
  { id: "ROCKET", name: "Rocket", emoji: "🚀", note: "ডাচ-বাংলা ব্যাংক" },
  { id: "STRIPE", name: "Card (Stripe)", emoji: "💳", note: "Visa / Mastercard" },
  { id: "COD", name: "Cash on Delivery", emoji: "💵", note: "পণ্য হাতে পেয়ে টাকা" },
];
export default function Checkout() {
  const { ready, cart, cartTotal, product, saveOrder, clearCart, notify } = useStore();
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    zone: "sylhet-moulvibazar",
    method: "BKASH",
  });
  const [busy, setBusy] = useState(false);
  // Coupons + zones: server first, seed fallback when offline.
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [zones, setZones] = useState<DeliveryZone[]>(SEED_ZONES);
  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number; freeDelivery: boolean } | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [couponBusy, setCouponBusy] = useState(false);
  useEffect(() => {
    Promise.allSettled([
      apiFetch("/api/coupons").then((d) => d.coupons?.length && setCoupons(d.coupons)),
      apiFetch("/api/zones").then((d) => d.zones?.length && setZones(d.zones)),
    ]).finally(() => setDataLoading(false));
  }, []);
  const zone = zones.find((z) => z.id === form.zone) || zones[0];
  const discount = applied ? Math.min(applied.discount, cartTotal) : 0;
  const fee = cart.length ? deliveryCharge(zone, cartTotal, applied?.freeDelivery) : 0;
  const total = cartTotal - discount + fee;

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return toast.error("Coupon code লিখুন");
    setCouponBusy(true);
    try {
      const d = await apiFetch("/api/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, subtotal: cartTotal }),
      });
      setApplied({ code, discount: d.discount || 0, freeDelivery: !!d.freeDelivery });
      toast.success(`Coupon applied ✅ ${code}`);
    } catch {
      // Server offline or coupon invalid — check locally for a clear message.
      const local = validateCouponLocal(coupons, code, cartTotal);
      if (!local.valid) return toast.error(local.error || "Coupon কাজ করছে না");
      setApplied({ code, discount: local.discount || 0, freeDelivery: !!local.freeDelivery });
      toast.success(`Coupon applied ✅ ${code} (preview)`);
    } finally {
      setCouponBusy(false);
    }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return toast.error("কার্ট খালি");
    // Same BD mobile rule the server uses — catch it here with a clear message
    // instead of silently saving an order the server rejected.
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+?880/, "0")))
      return toast.error("সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)");
    setBusy(true);
    const order: Order = {
      orderNumber: "CHD-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      customerName: form.name,
      customerPhone: form.phone,
      customerEmail: form.email,
      items: cart.flatMap((i) => {
        const x = product(i.id);
        if (!x) return []; // stale cart item, skip instead of crashing
        return [{
          id: x.id,
          title: x.title,
          qty: i.qty,
          price: priceOf(x),
          warrantyMonths: x.warrantyMonths,
        }];
      }),
      totalAmount: total,
      shippingFee: fee,
      couponCode: applied?.code,
      discountAmount: discount || undefined,
      zone: form.zone,
      deliveryAddress: form.address,
      paymentMethod: form.method,
      paymentStatus: form.method === "COD" ? "UNPAID" : "UNPAID",
      orderStatus: "PENDING",
      idempotencyKey: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    try {
      await apiFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
    } catch (err) {
      // Server reachable but rejected the order (validation): stop and show
      // why. Only a network failure (server offline) falls back to local save.
      if ((err as { status?: number })?.status) {
        setBusy(false);
        return toast.error(err instanceof Error ? err.message : "অর্ডার হয়নি, আবার চেষ্টা করুন");
      }
    }
    saveOrder(order);
    clearCart();
    notify("অর্ডার তৈরি হয়েছে ✅", `${order.orderNumber} • ${fmt(total)} • ${form.method}`);
    toast.success(
      form.method === "COD"
        ? "অর্ডার সম্পন্ন! ডেলিভারিতে টাকা দিন 💵"
        : "অর্ডার তৈরি (PENDING/UNPAID) — My Orders থেকে Pay Now করুন",
    );
    router.push("/orders");
  };
  const inp =
    "w-full bg-white border border-zinc-200 rounded-xl px-3.5 py-3 text-sm outline-none focus:border-[#7C3AED]";
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Checkout</h1>
      {!ready ? (
        <div className="mt-10"><Spinner size="lg" label="কার্ট লোড হচ্ছে…" /></div>
      ) : cart.length === 0 ? (
        <p className="text-zinc-400 mt-6">
          কার্ট খালি।{" "}
          <Link href="/" className="text-[#D97706]">
            কেনাকাটা করুন →
          </Link>
        </p>
      ) : (
        <form onSubmit={submit} className="grid md:grid-cols-5 gap-6 mt-6">
          <div className="md:col-span-3 space-y-3 bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5">
            <h2 className="font-bold">ডেলিভারির তথ্য</h2>
            <input
              required
              placeholder="আপনার নাম *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inp}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="মোবাইল নম্বর *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inp}
              />
              <input
                type="email"
                placeholder="ইমেইল"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inp}
              />
            </div>
            <textarea
              required
              placeholder="সম্পূর্ণ ঠিকানা *"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inp}
              rows={2}
            />
            <select
              value={form.zone}
              onChange={(e) => setForm({ ...form, zone: e.target.value })}
              className={inp}
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} — ডেলিভারি {fmt(z.charge)}
                  {z.freeAbove ? ` (free ≥ ${fmt(z.freeAbove)})` : ""}
                </option>
              ))}
            </select>
            <h2 className="font-bold pt-2">পেমেন্ট মাধ্যম</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {METHODS.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setForm({ ...form, method: m.id })}
                  className={`rounded-xl border p-3.5 text-left ${form.method === m.id ? "border-[#7C3AED] bg-violet-100/70" : "border-zinc-200 bg-zinc-100/70"}`}
                >
                  <span className="text-2xl block">{m.emoji}</span>
                  <span className="font-bold text-sm block mt-1">{m.name}</span>
                  <span className="text-[11px] text-zinc-400">{m.note}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500">
              ℹ️ Preview মোড: অর্ডার PENDING/UNPAID হিসেবে তৈরি হবে। আসল bKash/Nagad/Rocket/Stripe
              gateway credential বসালে webhook দিয়ে পেমেন্ট confirm হবে — নেট গেলেও অর্ডার হারাবে না।
            </p>
          </div>
          <div className="md:col-span-2 bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5 h-fit">
            <h2 className="font-bold mb-3">Order Summary</h2>
            {dataLoading && <p className="mb-3"><Spinner size="sm" label="Coupon ও delivery zone লোড হচ্ছে…" /></p>}
            {cart.map((i) => {
              const x = product(i.id);
              if (!x) return null;
              return (
                <div key={i.id} className="flex justify-between text-sm py-1.5">
                  <span>
                    <span className="inline-flex items-center gap-2"><Image src={x.image} alt="" width={36} height={36} className="w-9 h-9 rounded-md object-cover" />{x.title} × {i.qty}</span>
                  </span>
                  <span>{fmt(priceOf(x) * i.qty)}</span>
                </div>
              );
            })}
            <div className="flex justify-between text-sm py-1.5 text-zinc-400">
              <span>Subtotal</span>
              <span>{fmt(cartTotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm py-1.5 text-[#10B981]">
                <span>Coupon ছাড় ({applied?.code})</span>
                <span>−{fmt(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm py-1.5 text-zinc-400">
              <span>ডেলিভারি ফি ({zone?.name})</span>
              <span>{fee === 0 ? "FREE 🎉" : fmt(fee)}</span>
            </div>
            <div className="flex gap-2 mt-3">
              <input
                placeholder="Coupon code (WELCOME10 / FREEDEL)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#7C3AED] uppercase"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={couponBusy}
                className="px-4 rounded-xl bg-[#7C3AED] font-bold text-sm disabled:opacity-60 inline-flex items-center gap-2"
              >
                {couponBusy ? <><ButtonSpinner /> যাচাই…</> : "Apply"}
              </button>
            </div>
            {applied && (
              <p className="text-xs text-[#10B981] mt-2">
                ✅ {applied.code} applied
                {applied.freeDelivery ? " — free delivery" : ` — ছাড় ${fmt(discount)}`}{" "}
                <button type="button" className="text-zinc-400 underline" onClick={() => setApplied(null)}>
                  remove
                </button>
              </p>
            )}
            <div className="flex justify-between font-extrabold text-lg border-t border-zinc-200 mt-2 pt-3">
              <span>সর্বমোট</span>
              <span className="text-[#D97706]">{fmt(total)}</span>
            </div>
            <button
              disabled={busy}
              className="w-full mt-4 bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-xl py-3.5 font-bold disabled:opacity-50"
            >
              {busy ? <span className="inline-flex items-center gap-2"><ButtonSpinner /> অর্ডার হচ্ছে…</span> : "অর্ডার করুন →"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
