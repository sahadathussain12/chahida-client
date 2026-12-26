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
  { id: "BKASH", name: "bKash", emoji: "🩷", note: "Mobile banking" },
  { id: "NAGAD", name: "Nagad", emoji: "🟠", note: "Mobile banking" },
  { id: "ROCKET", name: "Rocket", emoji: "🚀", note: "Dutch-Bangla Bank" },
  { id: "STRIPE", name: "Card (Stripe)", emoji: "💳", note: "Visa / Mastercard" },
  { id: "COD", name: "Cash on Delivery", emoji: "💵", note: "Pay when you receive your product" },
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
    if (!code) return toast.error("Enter a coupon code");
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
      if (!local.valid) return toast.error(local.error || "This coupon is not working");
      setApplied({ code, discount: local.discount || 0, freeDelivery: !!local.freeDelivery });
      toast.success(`Coupon applied ✅ ${code} (preview)`);
    } finally {
      setCouponBusy(false);
    }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return toast.error("Your cart is empty");
    // Same BD mobile rule the server uses — catch it here with a clear message
    // instead of silently saving an order the server rejected.
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+?880/, "0")))
      return toast.error("Enter a valid mobile number (01XXXXXXXXX)");
    setBusy(true);
    // S2/S6: send only product IDs + quantities, coupon code and zone ID.
    // The server computes prices/discount/fee/total and generates the
    // order number; the order it returns is the one we keep.
    const idempotencyKey = crypto.randomUUID();
    let order: Order = {
      orderNumber: "CHD-LOCAL-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      customerName: form.name,
      customerPhone: form.phone,
      customerEmail: form.email,
      items: cart.flatMap((i) => {
        const x = product(i.id);
        if (!x) return [];
        return [{ id: x.id, title: x.title, qty: i.qty, price: priceOf(x), warrantyMonths: x.warrantyMonths }];
      }),
      totalAmount: total,
      shippingFee: fee,
      couponCode: applied?.code,
      discountAmount: discount || undefined,
      zone: form.zone,
      deliveryAddress: form.address,
      paymentMethod: form.method,
      paymentStatus: "UNPAID",
      orderStatus: "PENDING",
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };
    try {
      const d = await apiFetch("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName: form.name,
          customerPhone: form.phone,
          customerEmail: form.email || undefined,
          deliveryAddress: form.address,
          items: cart.map((i) => ({ id: i.id, qty: i.qty })),
          couponCode: applied?.code,
          zone: form.zone,
          paymentMethod: form.method,
          idempotencyKey,
        }),
      });
      if (d.order) order = d.order as Order;
    } catch (err) {
      // Server reachable but rejected the order (validation): stop and show
      // why. Only a network failure (server offline) falls back to local save.
      if ((err as { status?: number })?.status) {
        setBusy(false);
        return toast.error(err instanceof Error ? err.message : "Order failed, please try again");
      }
    }
    saveOrder(order);
    clearCart();
    notify("Order placed ✅", `${order.orderNumber} • ${fmt(order.totalAmount)} • ${form.method}`);
    // Card payment: go to Stripe's hosted checkout page (test card 4242…).
    if (form.method === "STRIPE") {
      try {
        const d = await apiFetch("/api/payments/stripe/create-session", {
          method: "POST",
          body: JSON.stringify({ orderNumber: order.orderNumber }),
        });
        if (d.url) {
          toast.success("Redirecting to Stripe secure checkout 💳");
          window.location.href = d.url;
          return;
        }
        throw new Error("Stripe did not return a checkout link");
      } catch (err) {
        setBusy(false);
        toast.error(
          (err instanceof Error ? err.message : "Stripe checkout failed") +
            " — order saved, use Pay Now from My Orders.",
        );
        router.push("/orders");
        return;
      }
    }
    toast.success(
      form.method === "COD"
        ? "Order complete! Pay on delivery 💵"
        : "Order created (PENDING/UNPAID) — payment confirmation is pending",
    );
    router.push("/orders");
  };
  const inp =
    "w-full bg-white border border-zinc-200 rounded-xl px-3.5 py-3 text-sm outline-none focus:border-[#7C3AED]";
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Checkout</h1>
      {!ready ? (
        <div className="mt-10"><Spinner size="lg" label="Loading cart…" /></div>
      ) : cart.length === 0 ? (
        <p className="text-zinc-400 mt-6">
          Your cart is empty.{" "}
          <Link href="/" className="text-[#D97706]">
            Shop now →
          </Link>
        </p>
      ) : (
        <form onSubmit={submit} className="grid md:grid-cols-5 gap-6 mt-6">
          <div className="md:col-span-3 space-y-3 bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5">
            <h2 className="font-bold">Delivery Information</h2>
            <input
              required
              placeholder="Your name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inp}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Mobile number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inp}
              />
              <input
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inp}
              />
            </div>
            <textarea
              required
              placeholder="Full address *"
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
                  {z.name} — delivery {fmt(z.charge)}
                  {z.freeAbove ? ` (free ≥ ${fmt(z.freeAbove)})` : ""}
                </option>
              ))}
            </select>
            <h2 className="font-bold pt-2">Payment Method</h2>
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
              ℹ️ Your order will be created as PENDING/UNPAID. Once real bKash/Nagad/Rocket/Stripe
              gateway credentials are added, payment will be confirmed by webhook — your order will not be lost even if the connection drops.
            </p>
          </div>
          <div className="md:col-span-2 bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5 h-fit">
            <h2 className="font-bold mb-3">Order Summary</h2>
            {dataLoading && <p className="mb-3"><Spinner size="sm" label="Loading coupons and delivery zones…" /></p>}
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
                <span>Coupon discount ({applied?.code})</span>
                <span>−{fmt(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm py-1.5 text-zinc-400">
              <span>Delivery fee ({zone?.name})</span>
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
                {couponBusy ? <><ButtonSpinner /> Checking…</> : "Apply"}
              </button>
            </div>
            {applied && (
              <p className="text-xs text-[#10B981] mt-2">
                ✅ {applied.code} applied
                {applied.freeDelivery ? " — free delivery" : ` — discount ${fmt(discount)}`}{" "}
                <button type="button" className="text-zinc-400 underline" onClick={() => setApplied(null)}>
                  remove
                </button>
              </p>
            )}
            <div className="flex justify-between font-extrabold text-lg border-t border-zinc-200 mt-2 pt-3">
              <span>Total</span>
              <span className="text-[#D97706]">{fmt(total)}</span>
            </div>
            <button
              disabled={busy}
              className="w-full mt-4 bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-xl py-3.5 font-bold disabled:opacity-50"
            >
              {busy ? <span className="inline-flex items-center gap-2"><ButtonSpinner /> Placing order…</span> : "Place Order →"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
