"use client";
import { apiFetch, isServerRejection } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { fmt, priceOf, Order } from "@/lib/data";
import { DeliveryZone, SEED_ZONES, deliveryCharge } from "@/lib/commerce";
import { useStore } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { Spinner, ButtonSpinner } from "@/components/spinner";
import { toast } from "react-toastify";
const METHODS = [
  { id: "STRIPE", name: "Card (Stripe)", emoji: "💳", note: "Visa / Mastercard" },
  { id: "COD", name: "Cash on Delivery", emoji: "💵", note: "Pay when you receive your product" },
];
export default function Checkout() {
  const { ready, cart, cartTotal, product, saveOrder, clearCart, notify, catalogReady, catalogSource } = useStore();
  const { user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    zone: "sylhet-moulvibazar",
    method: "COD",
  });
  const [busy, setBusy] = useState(false);
  // Zones: server first, seed fallback for display when offline (the server
  // recomputes the fee on the order itself). Coupons are NEVER validated
  // from a local list — only the server can apply one (see applyCoupon).
  const [zones, setZones] = useState<DeliveryZone[]>(SEED_ZONES);
  const [couponInput, setCouponInput] = useState("");
  const [applied, setApplied] = useState<{
    code: string;
    discount: number;
    freeDelivery: boolean;
    subtotal: number; // subtotal the server validated against
  } | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [couponBusy, setCouponBusy] = useState(false);
  // One idempotency key per checkout attempt: retrying after a dropped
  // connection reuses it, so the server returns the same order instead of
  // creating a duplicate. Reset only after a confirmed order.
  const idempotencyRef = useRef<string | null>(null);
  useEffect(() => {
    apiFetch("/api/zones")
      .then((d) => d.zones?.length && setZones(d.zones))
      .catch(() => {})
      .finally(() => setDataLoading(false));
  }, []);
  // Prefill from the logged-in account (still editable).
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      name: f.name || user.name || "",
      email: f.email || user.email || "",
      phone: f.phone || user.phone || "",
    }));
  }, [user]);
  const zone = zones.find((z) => z.id === form.zone) || zones[0];
  const discount = applied ? Math.min(applied.discount, cartTotal) : 0;
  const fee = cart.length ? deliveryCharge(zone, cartTotal, applied?.freeDelivery) : 0;
  const total = cartTotal - discount + fee;

  // Server-validated coupons only. A code the server rejects is never
  // applied from a local/seed list, and when the server is unreachable no
  // coupon is applied at all — the customer is told clearly.
  const validateCouponOnServer = async (code: string, subtotal: number) => {
    const d = await apiFetch("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    });
    if (d.valid === false) throw Object.assign(new Error(d.error || "Coupon is not valid"), { status: 400 });
    return { code, discount: d.discount || 0, freeDelivery: !!d.freeDelivery, subtotal };
  };
  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return toast.error("Enter a coupon code");
    setCouponBusy(true);
    try {
      setApplied(await validateCouponOnServer(code, cartTotal));
      toast.success(`Coupon applied ✅ ${code}`);
    } catch (err) {
      if (isServerRejection(err)) {
        // Server said no (unknown/expired/min-order): not applied.
        toast.error(err.message || "This coupon is not working");
      } else {
        toast.error(
          "Couldn't reach the server to check this coupon, so it was not applied. Try again when the connection is back.",
        );
      }
    } finally {
      setCouponBusy(false);
    }
  };
  // If the cart total changes after a coupon was applied, the server must
  // re-validate it for the new subtotal; a rejection removes the coupon.
  useEffect(() => {
    if (!applied || applied.subtotal === cartTotal || cart.length === 0) return;
    let cancelled = false;
    validateCouponOnServer(applied.code, cartTotal)
      .then((next) => { if (!cancelled) setApplied(next); })
      .catch((err) => {
        if (cancelled) return;
        setApplied(null);
        toast.error(
          isServerRejection(err)
            ? `Coupon ${applied.code} removed: ${err.message}`
            : `Coupon ${applied.code} removed — couldn't reach the server to re-check it.`,
        );
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartTotal]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!cart.length) return toast.error("Your cart is empty");
    if (!catalogReady) return toast.error("Products are still loading — one moment, please");
    if (cart.some((i) => !product(i.id)))
      return toast.error("Some cart items are no longer available. Please review your cart.");
    // Same BD mobile rule the server uses — catch it here with a clear message.
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, "").replace(/^\+?880/, "0")))
      return toast.error("Enter a valid mobile number (01XXXXXXXXX)");
    setBusy(true);
    // Send only product IDs + quantities, coupon code and zone ID. The
    // server computes prices/discount/fee/total and generates the order
    // number. apiFetch attaches the login token when logged in, so the
    // order is saved to the account (guests check out without one).
    if (!idempotencyRef.current) idempotencyRef.current = crypto.randomUUID();
    let order: Order;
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
          idempotencyKey: idempotencyRef.current,
        }),
      });
      if (!d.order?.orderNumber) throw new Error("Server did not confirm the order");
      order = d.order as Order;
    } catch (err) {
      // No fake success: whether the server rejected the order or could not
      // be reached at all, nothing is saved locally, the cart stays intact,
      // and the customer can simply retry (same idempotency key).
      setBusy(false);
      if (isServerRejection(err)) {
        toast.error(err.message || "Order failed, please try again");
      } else {
        toast.error(
          "Couldn't reach the server — your order was NOT placed. Your cart is saved; check your connection and tap Place Order again.",
        );
      }
      return;
    }
    idempotencyRef.current = null;
    // Keep a device copy of the server-confirmed order (guest tracking,
    // vault, assistant). The server order is the real one.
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
  if (user?.role === "ADMIN")
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-extrabold">Checkout</h1>
        <p className="text-zinc-500 mt-6">Admin accounts cannot place orders. Customers and sellers can buy.</p>
        <Link href="/dashboard/admin" className="text-[#D97706] font-bold">Go to Admin Dashboard →</Link>
      </div>
    );
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Checkout</h1>
      {!ready || !catalogReady ? (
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
          {catalogSource === "offline" && (
            <p className="md:col-span-5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              ⚠️ Server unreachable right now — your cart is safe, but the order can only be placed once the connection is back. No order will be created offline.
            </p>
          )}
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
              ℹ️ Cash on Delivery: pay when you receive your product. Card (Stripe test): your order is created as PENDING/UNPAID and payment is confirmed by the Stripe webhook — your order will not be lost even if the connection drops.
            </p>
          </div>
          <div className="md:col-span-2 bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-5 h-fit">
            <h2 className="font-bold mb-3">Order Summary</h2>
            {dataLoading && <p className="mb-3"><Spinner size="sm" label="Loading delivery zones…" /></p>}
            {cart.map((i) => {
              const x = product(i.id);
              if (!x) return null;
              return (
                <div key={i.id} className="flex justify-between text-sm py-1.5">
                  <span>
                    <span className="inline-flex items-center gap-2">{x.image ? <Image src={x.image} alt="" width={36} height={36} className="w-9 h-9 rounded-md object-cover" /> : <span className="grid w-9 h-9 place-items-center rounded-md bg-violet-50">{x.emoji}</span>}{x.title} × {i.qty}</span>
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
