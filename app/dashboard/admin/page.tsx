"use client";
import Image from "next/image";
import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import { fmt, Product, Order } from "@/lib/data";
import { toast } from "react-toastify";
import { useStore } from "@/components/store";
import { Coupon, DeliveryZone, SEED_COUPONS, SEED_ZONES } from "@/lib/commerce";
import { Spinner, ButtonSpinner, PageSpinner } from "@/components/spinner";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
export default function Admin() {
  // 🔒 Admin only: normal user (CUSTOMER/SELLER) admin page-e dhukte parbe na.
  const { user, ready } = useAuth();
  const router = useRouter();
  const isAdmin = user?.role === "ADMIN";
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login?next=/dashboard/admin");
    else if (!isAdmin) { toast.error("This page is for Admins only"); router.replace("/"); }
  }, [ready, user, isAdmin, router]);
  const { orders: localOrders, updateOrder, catalog, catalogReady, refreshCatalog } = useStore();
  const [logs, setLogs] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { if (!isAdmin) return; apiFetch("/api/analytics").then((d) => setAnalytics(d.analytics)).catch(() => {}); }, [isAdmin]);
  // Server orders (admin login) merged over local preview orders, so an order
  // placed on another browser/device also shows here.
  const [serverOrders, setServerOrders] = useState<Order[]>([]);
  const orders = [
    ...serverOrders,
    ...localOrders.filter((o) => !serverOrders.some((s) => s.orderNumber === o.orderNumber)),
  ];
  const changeStatus = async (o: Order, orderStatus: string) => {
    setBusy("status-" + o.orderNumber);
    // COD collected at delivery: DELIVERED also means the cash was paid.
    const paymentStatus =
      orderStatus === "DELIVERED" && o.paymentMethod === "COD" ? "PAID" : undefined;
    updateOrder(o.orderNumber, { orderStatus, ...(paymentStatus ? { paymentStatus } : {}) });
    setServerOrders((xs) =>
      xs.map((x) =>
        x.orderNumber === o.orderNumber
          ? { ...x, orderStatus, ...(paymentStatus ? { paymentStatus } : {}) }
          : x,
      ),
    );
    try {
      await apiFetch(`/api/orders/${o.orderNumber}/status`, {
        method: "PATCH",
        body: JSON.stringify({ orderStatus, ...(paymentStatus ? { paymentStatus } : {}) }),
      });
      toast.success(`${o.orderNumber} → ${orderStatus} ✓ (server)`);
    } catch {
      toast.success(`${o.orderNumber} → ${orderStatus} ✓ (local preview)`);
    } finally {
      setBusy(null);
    }
  };
  // Products: DB catalog from the store (seller products included; static
  // list only when offline). Local copy so edit/delete reflects instantly.
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    if (catalogReady) setProducts(catalog);
    // Sync once when the catalog first loads; later refreshes are applied
    // by the edit/delete handlers below so local edits are not clobbered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogReady]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: "", price: 0, stock: 0 });

  const startEdit = (x: Product) => {
    setEditing(x.id);
    setDraft({ title: x.title, price: x.discountPrice ?? x.price, stock: x.stock });
  };
  const saveEdit = async (id: string) => {
    setBusy("save-" + id);
    setProducts((ps) =>
      ps.map((x) => (x.id === id ? { ...x, title: draft.title, price: draft.price, discountPrice: undefined, stock: draft.stock } : x)),
    );
    try {
      await apiFetch(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(draft) });
      refreshCatalog();
      toast.success("Product updated ✓ (server)");
    } catch {
      toast.success("Product updated ✓ (local preview)");
    } finally {
      setBusy(null);
      setEditing(null);
    }
  };
  const deleteProduct = async (x: Product) => {
    if (!confirm(`Delete "${x.title}"?`)) return;
    setBusy("del-" + x.id);
    setProducts((ps) => ps.filter((p) => p.id !== x.id));
    try {
      await apiFetch(`/api/products/${x.id}`, { method: "DELETE" });
      refreshCatalog();
      toast.success("Product deleted ✓ (server)");
    } catch {
      toast.success("Product deleted ✓ (local preview)");
    } finally {
      setBusy(null);
    }
  };
  // Coupons + zones: server first, seed fallback; add/delete update locally
  // too, so the preview works even when the server is offline / not admin.
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);
  const [zones, setZones] = useState<DeliveryZone[]>(SEED_ZONES);
  const [couponDraft, setCouponDraft] = useState({ code: "", type: "PERCENT", value: 10, minOrder: 0 });
  const [zoneDraft, setZoneDraft] = useState({ name: "", charge: 60, freeAbove: 0 });
  useEffect(() => {
    apiFetch("/api/coupons").then((d) => d.coupons?.length && setCoupons(d.coupons)).catch(() => {});
    apiFetch("/api/zones").then((d) => d.zones?.length && setZones(d.zones)).catch(() => {});
  }, []);
  const addCoupon = async () => {
    const code = couponDraft.code.trim().toUpperCase();
    if (!code) return toast.error("Enter a coupon code");
    const coupon: Coupon = {
      code,
      type: couponDraft.type as Coupon["type"],
      value: couponDraft.type === "FREE_DELIVERY" ? 0 : Number(couponDraft.value) || 0,
      minOrder: Number(couponDraft.minOrder) || 0,
      active: true,
    };
    setBusy("add-coupon");
    setCoupons((cs) => [coupon, ...cs.filter((c) => c.code !== code)]);
    setCouponDraft({ ...couponDraft, code: "" });
    try {
      await apiFetch("/api/coupons", { method: "POST", body: JSON.stringify(coupon) });
      toast.success("Coupon added ✓ (server)");
    } catch {
      toast.success("Coupon added ✓ (local preview — admin login + server needed to save)");
    } finally {
      setBusy(null);
    }
  };
  const deleteCoupon = async (code: string) => {
    if (!confirm(`Delete coupon "${code}"?`)) return;
    setBusy("del-coupon-" + code);
    setCoupons((cs) => cs.filter((c) => c.code !== code));
    try {
      await apiFetch(`/api/coupons/${code}`, { method: "DELETE" });
      toast.success("Coupon deleted ✓ (server)");
    } catch {
      toast.success("Coupon deleted ✓ (local preview)");
    } finally {
      setBusy(null);
    }
  };
  const addZone = async () => {
    if (!zoneDraft.name.trim()) return toast.error("Enter a zone name");
    const zone: DeliveryZone = {
      id: "zone-" + Date.now(),
      name: zoneDraft.name.trim(),
      charge: Number(zoneDraft.charge) || 0,
      freeAbove: Number(zoneDraft.freeAbove) > 0 ? Number(zoneDraft.freeAbove) : null,
    };
    setBusy("add-zone");
    setZones((zs) => [...zs, zone]);
    setZoneDraft({ name: "", charge: 60, freeAbove: 0 });
    try {
      const d = await apiFetch("/api/zones", { method: "POST", body: JSON.stringify(zone) });
      if (d.zone) setZones((zs) => zs.map((z) => (z.id === zone.id ? d.zone : z)));
      toast.success("Zone added ✓ (server)");
    } catch {
      toast.success("Zone added ✓ (local preview — admin login + server needed to save)");
    } finally {
      setBusy(null);
    }
  };
  const deleteZone = async (z: DeliveryZone) => {
    if (!confirm(`Delete zone "${z.name}"?`)) return;
    setBusy("del-zone-" + z.id);
    setZones((zs) => zs.filter((x) => x.id !== z.id));
    try {
      await apiFetch(`/api/zones/${z.id}`, { method: "DELETE" });
      toast.success("Zone deleted ✓ (server)");
    } catch {
      toast.success("Zone deleted ✓ (local preview)");
    } finally {
      setBusy(null);
    }
  };
  useEffect(() => {
    apiFetch("/api/orders")
      .then((d) => {
        setLogs(d.syncLogs || []);
        if (Array.isArray(d.orders)) setServerOrders(d.orders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localOrders.length]);
  const revenue = orders
    .filter((o) => o.paymentStatus === "PAID")
    .reduce((s, o) => s + o.totalAmount, 0);
  const low = products.filter((x) => x.stock < 20);
  const warranties = orders.flatMap((o) => o.items.filter((i) => i.warrantyMonths > 0)).length;
  const kpis = [
    ["💰 Total revenue (PAID)", fmt(revenue)],
    ["📦 Total orders", orders.length],
    ["✅ Paid", orders.filter((o) => o.paymentStatus === "PAID").length],
    ["⏳ Pending/Unpaid", orders.filter((o) => o.paymentStatus === "UNPAID").length],
    ["⚠️ Low Stock", low.length],
    ["🛡 Active Warranty", warranties],
  ];
  if (!ready || !isAdmin) return <PageSpinner label="Verifying admin…" />;
  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold">Admin Command Center 🎛</h1>
      <p className="text-zinc-500 text-sm mt-1">
        Preview data (browser localStorage + seed). Add the MongoDB URI to load live data.
      </p>
      {loading && <p className="mt-4"><Spinner label="Loading orders and analytics from server…" /></p>}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          {[["Server Order", analytics.orderCount], ["Revenue", fmt(analytics.revenue)], ["Paid Revenue", fmt(analytics.paidRevenue)], ["User", analytics.userCount]].map(([label, v]) => (
            <div key={label as string} className="bg-violet-50 border border-violet-200 rounded-2xl p-4">
              <p className="text-xs text-zinc-500">{label} (server)</p>
              <p className="text-2xl font-extrabold mt-1">{v}</p>
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mt-6">
        {kpis.map(([label, v]) => (
          <div
            key={label as string}
            className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-4"
          >
            <p className="text-xs text-zinc-400">{label}</p>
            <p className="text-2xl font-extrabold mt-1">{v}</p>
          </div>
        ))}
      </div>
      <h2 className="text-xl font-extrabold mt-10 mb-3">Orders</h2>
      <div className="overflow-auto bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="text-left text-zinc-400 border-b border-zinc-200">
              {["Order", "Customer", "Total", "Payment", "Status", "Action"].map((h) => (
                <th key={h} className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-zinc-500">
                  No orders yet — try checking out.
                </td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.orderNumber} className="border-b border-zinc-200">
                <td className="p-3 mono">{o.orderNumber}</td>
                <td className="p-3">
                  {o.customerName}
                  <span className="block text-xs text-zinc-500">{o.customerPhone}</span>
                </td>
                <td className="p-3 font-bold">{fmt(o.totalAmount)}</td>
                <td className="p-3">
                  {o.paymentMethod} • {o.paymentStatus}
                </td>
                <td className="p-3">{o.orderStatus}</td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-2">
                  <select
                    value={o.orderStatus}
                    disabled={busy === "status-" + o.orderNumber}
                    onChange={(e) => changeStatus(o, e.target.value)}
                    className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 disabled:opacity-60"
                  >
                    {["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  {busy === "status-" + o.orderNumber && <Spinner size="sm" />}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid lg:grid-cols-2 gap-6 mt-10">
        <div>
          <h2 className="text-xl font-extrabold mb-3">Products ({products.length})</h2>
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl divide-y divide-zinc-200 max-h-96 overflow-auto">
            {products.map((x) => (
              <div key={x.id} className="p-3 text-sm">
                <div className="flex items-center gap-3">
                  <Image src={x.image} alt={x.title} width={44} height={44} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                  <span className="flex-1">{x.title}</span>
                  <span className="text-[#D97706] font-bold">{fmt(x.discountPrice ?? x.price)}</span>
                  <span className={x.stock < 20 ? "text-[#F59E0B] font-bold" : "text-zinc-500"}>
                    Stock {x.stock}
                  </span>
                  <button onClick={() => startEdit(x)} className="px-2 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200" title="Edit">✏️ Edit</button>
                  <button onClick={() => deleteProduct(x)} disabled={busy === "del-" + x.id} className="px-2 py-1 rounded-lg bg-red-50 text-[#EF4444] hover:bg-red-100 disabled:opacity-60" title="Delete">{busy === "del-" + x.id ? <Spinner size="sm" /> : "🗑 Delete"}</button>
                </div>
                {editing === x.id && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="flex-1 min-w-40 bg-white border border-zinc-200 rounded-lg px-2 py-1.5" placeholder="Title" />
                    <input type="number" value={draft.price} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} className="w-28 bg-white border border-zinc-200 rounded-lg px-2 py-1.5" placeholder="Price ৳" />
                    <input type="number" value={draft.stock} onChange={(e) => setDraft({ ...draft, stock: Number(e.target.value) })} className="w-24 bg-white border border-zinc-200 rounded-lg px-2 py-1.5" placeholder="Stock" />
                    <button onClick={() => saveEdit(x.id)} disabled={busy === "save-" + x.id} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] font-bold disabled:opacity-60 inline-flex items-center gap-2">{busy === "save-" + x.id ? <><ButtonSpinner /> Save…</> : "Save"}</button>
                    <button onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg bg-zinc-100">Cancel</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-xl font-extrabold mb-3">
            Automation Sync Log (n8n / Zapier / Airtable)
          </h2>
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl divide-y divide-zinc-200 max-h-96 overflow-auto">
            {logs.length === 0 && (
              <p className="p-4 text-zinc-500 text-sm">
                Sync logs will appear here when orders come in. Without env vars, it will show SKIPPED.
              </p>
            )}
            {logs.map((l) => (
              <div key={l.id} className="p-3 text-sm flex gap-2">
                <span className="font-bold">{l.target}</span>
                <span className="text-zinc-400">{l.event}</span>
                <span className="ml-auto text-xs">{l.status}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-500 mt-3">
            ⚠️ Low stock: {low.map((x) => x.title).join(", ") || "none"}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-10">
        <div>
          <h2 className="text-xl font-extrabold mb-3">Coupons ({coupons.length}) 🎟️</h2>
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-3">
            <div className="flex flex-wrap gap-2">
              <input value={couponDraft.code} onChange={(e) => setCouponDraft({ ...couponDraft, code: e.target.value.toUpperCase() })} className="flex-1 min-w-32 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm uppercase" placeholder="CODE" />
              <select value={couponDraft.type} onChange={(e) => setCouponDraft({ ...couponDraft, type: e.target.value })} className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm">
                <option value="PERCENT">% off</option>
                <option value="FLAT">৳ off</option>
                <option value="FREE_DELIVERY">Free delivery</option>
              </select>
              <input type="number" value={couponDraft.value} onChange={(e) => setCouponDraft({ ...couponDraft, value: Number(e.target.value) })} className="w-20 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Value" />
              <input type="number" value={couponDraft.minOrder} onChange={(e) => setCouponDraft({ ...couponDraft, minOrder: Number(e.target.value) })} className="w-24 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Min ৳" />
              <button onClick={addCoupon} disabled={busy === "add-coupon"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] font-bold text-sm disabled:opacity-60 inline-flex items-center gap-2">{busy === "add-coupon" ? <><ButtonSpinner /> Add…</> : "+ Add"}</button>
            </div>
            <div className="divide-y divide-zinc-200 mt-2">
              {coupons.map((c) => (
                <div key={c.code} className="py-2.5 text-sm flex items-center gap-3">
                  <span className="font-bold mono">{c.code}</span>
                  <span className="text-zinc-400">
                    {c.type === "PERCENT" ? `${c.value}% off` : c.type === "FLAT" ? `${fmt(c.value)} off` : "Free delivery"}
                    {c.minOrder ? ` · min ${fmt(c.minOrder)}` : ""}
                    {c.active ? "" : " · inactive"}
                  </span>
                  <button onClick={() => deleteCoupon(c.code)} disabled={busy === "del-coupon-" + c.code} className="ml-auto px-2 py-1 rounded-lg bg-red-50 text-[#EF4444] hover:bg-red-100 disabled:opacity-60">{busy === "del-coupon-" + c.code ? <Spinner size="sm" /> : "🗑 Delete"}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <h2 className="text-xl font-extrabold mb-3">Delivery Zones ({zones.length}) 🚚</h2>
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-3">
            <div className="flex flex-wrap gap-2">
              <input value={zoneDraft.name} onChange={(e) => setZoneDraft({ ...zoneDraft, name: e.target.value })} className="flex-1 min-w-32 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Zone name" />
              <input type="number" value={zoneDraft.charge} onChange={(e) => setZoneDraft({ ...zoneDraft, charge: Number(e.target.value) })} className="w-24 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Charge ৳" />
              <input type="number" value={zoneDraft.freeAbove} onChange={(e) => setZoneDraft({ ...zoneDraft, freeAbove: Number(e.target.value) })} className="w-28 bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Free ≥ ৳" />
              <button onClick={addZone} disabled={busy === "add-zone"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] font-bold text-sm disabled:opacity-60 inline-flex items-center gap-2">{busy === "add-zone" ? <><ButtonSpinner /> Add…</> : "+ Add"}</button>
            </div>
            <div className="divide-y divide-zinc-200 mt-2">
              {zones.map((z) => (
                <div key={z.id} className="py-2.5 text-sm flex items-center gap-3">
                  <span className="flex-1">{z.name}</span>
                  <span className="text-[#D97706] font-bold">{fmt(z.charge)}</span>
                  <span className="text-zinc-500 text-xs">{z.freeAbove ? `free ≥ ${fmt(z.freeAbove)}` : "no free"}</span>
                  <button onClick={() => deleteZone(z)} disabled={busy === "del-zone-" + z.id} className="px-2 py-1 rounded-lg bg-red-50 text-[#EF4444] hover:bg-red-100 disabled:opacity-60">{busy === "del-zone-" + z.id ? <Spinner size="sm" /> : "🗑 Delete"}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
