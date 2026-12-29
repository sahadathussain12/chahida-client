"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/api";
import { CATEGORIES, Product, fmt } from "@/lib/data";
import { PageSpinner, Spinner, ButtonSpinner } from "@/components/spinner";
import { useStore } from "@/components/store";

type SellerStats = {
  productCount: number;
  totalStock: number;
  lowStockCount: number;
  orderCount: number;
  unitsSold: number;
  revenueEstimate: number;
  paidRevenue: number;
};

const emptyStats: SellerStats = {
  productCount: 0,
  totalStock: 0,
  lowStockCount: 0,
  orderCount: 0,
  unitsSold: 0,
  revenueEstimate: 0,
  paidRevenue: 0,
};

const inputCls =
  "w-full rounded-xl bg-white/80 border border-[#E4E4E7] px-3 py-2.5 text-sm outline-none focus:border-[#7C3AED] placeholder:text-zinc-500";

const emptyForm = {
  title: "",
  price: "",
  category: "electronics",
  stock: "",
  image: "",
  warrantyMonths: "0",
};

export default function SellerDashboard() {
  const { user, ready } = useAuth();
  const { refreshCatalog } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<SellerStats>(emptyStats);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const canSell = user?.role === "SELLER" || user?.role === "ADMIN";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productData, statsData] = await Promise.all([
        apiFetch("/api/seller/products"),
        apiFetch("/api/seller/stats"),
      ]);
      setProducts(productData.products || []);
      setStats({ ...emptyStats, ...(statsData.stats || {}) });
    } catch {
      toast.error("Seller data failed to load — check if the server is running");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && canSell) load();
  }, [ready, canSell, load]);

  async function addProduct(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await apiFetch("/api/products", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          price: Number(form.price),
          category: form.category,
          stock: Number(form.stock),
          image: form.image.trim(),
          warrantyMonths: Number(form.warrantyMonths),
        }),
      });
      setProducts((current) => [data.product, ...current]);
      refreshCatalog(); // new product appears on the storefront right away
      setForm(emptyForm);
      toast.success("Product added ✓");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add the product");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setEditForm({
      title: product.title,
      price: String(product.discountPrice ?? product.price),
      category: product.category,
      stock: String(product.stock),
      image: product.image || "",
      warrantyMonths: String(product.warrantyMonths),
    });
  }

  async function saveEdit(product: Product) {
    setBusy(true);
    try {
      const data = await apiFetch(`/api/products/${product.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editForm.title.trim(),
          price: Number(editForm.price),
          category: editForm.category,
          stock: Number(editForm.stock),
          image: editForm.image.trim(),
          warrantyMonths: Number(editForm.warrantyMonths),
        }),
      });
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? data.product : item)),
      );
      setEditingId(null);
      refreshCatalog();
      toast.success("Product updated ✓");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the product");
    } finally {
      setBusy(false);
    }
  }

  async function removeProduct(product: Product) {
    if (!confirm(`Delete "${product.title}"?`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/products/${product.id}`, { method: "DELETE" });
      setProducts((current) => current.filter((item) => item.id !== product.id));
      refreshCatalog();
      toast.success("Product deleted ✓");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the product");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return <PageSpinner label="Loading seller dashboard…" />;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-3xl p-8">
          <h1 className="text-2xl font-extrabold">Seller Dashboard 🏪</h1>
          <p className="text-zinc-400 mt-2">Log in with a Seller account first to add products.</p>
          <div className="flex justify-center gap-3 mt-6">
            <Link href="/login" className="rounded-xl px-5 py-2.5 font-bold bg-gradient-to-r from-[#7C3AED] to-[#D97706]">
              Login
            </Link>
            <Link href="/register" className="rounded-xl px-5 py-2.5 font-bold bg-zinc-100">
              Seller Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!canSell) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-3xl p-8">
          <h1 className="text-2xl font-extrabold">Seller account required 🏪</h1>
          <p className="text-zinc-400 mt-2">
            Your current account is a Customer account. Create a new account as a Seller to sell products.
          </p>
          <Link href="/register" className="inline-block mt-6 rounded-xl px-5 py-2.5 font-bold bg-gradient-to-r from-[#7C3AED] to-[#D97706]">
            Seller Register
          </Link>
        </div>
      </div>
    );
  }

  const cards = [
    ["📦 My Products", stats.productCount],
    ["🧺 Total Stock", stats.totalStock],
    ["⚠️ Low Stock", stats.lowStockCount],
    ["🛒 Orders", stats.orderCount],
    ["✅ Sold", `${stats.unitsSold} pcs`],
    ["💰 Revenue Estimate", fmt(stats.revenueEstimate)],
    ["💳 Paid Revenue", fmt(stats.paidRevenue)],
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Seller Dashboard 🏪</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {user.name} · {user.role}
            {user.role === "ADMIN" ? " · showing products from all sellers" : " · only your products"}
          </p>
        </div>
        <button onClick={load} disabled={loading} className="rounded-xl bg-zinc-100 px-4 py-2 text-sm font-bold disabled:opacity-60 inline-flex items-center gap-2">
          {loading ? <><Spinner size="sm" /> Loading…</> : "↻ Refresh"}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 mt-6">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-4">
            <p className="text-xs text-zinc-400">{label}</p>
            <p className="text-2xl font-extrabold mt-1">{value}</p>
          </div>
        ))}
      </div>

      {!loading && user.role === "SELLER" && products.length === 0 && (
        <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Your dashboard is empty because this seller account has not added any
          products yet. The products already in the shop belong to Chahida
          Official, so they do not appear here — and orders, stock and revenue
          only count your own products. Add your first product with the form
          below and it will show up here and in the shop.
        </p>
      )}

      <div className="grid lg:grid-cols-[380px_1fr] gap-6 mt-10 items-start">
        <form onSubmit={addProduct} className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-3xl p-5 space-y-3">
          <h2 className="text-xl font-extrabold">Add a New Product</h2>
          <input
            className={inputCls}
            placeholder="Product title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            minLength={2}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className={inputCls}
              type="number"
              min="1"
              placeholder="Price ৳"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <input
              className={inputCls}
              type="number"
              min="0"
              placeholder="Stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
          </div>
          <select
            className={inputCls}
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            aria-label="Category"
          >
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.emoji} {category.name}
              </option>
            ))}
          </select>
          <input
            className={inputCls}
            type="url"
            placeholder="Image URL (https://…)"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
          />
          <label className="block text-sm text-zinc-400">
            Warranty (months)
            <input
              className={`${inputCls} mt-1`}
              type="number"
              min="0"
              max="120"
              value={form.warrantyMonths}
              onChange={(e) => setForm({ ...form, warrantyMonths: e.target.value })}
            />
          </label>
          <button
            disabled={busy}
            className="w-full rounded-xl py-3 font-bold bg-gradient-to-r from-[#7C3AED] to-[#D97706] disabled:opacity-60"
          >
            {busy ? <span className="inline-flex items-center gap-2"><ButtonSpinner /> Please wait…</span> : "+ Add Product"}
          </button>
        </form>

        <section>
          <h2 className="text-xl font-extrabold mb-3">
            {user.role === "ADMIN" ? "All Products" : "My Products"} ({products.length})
          </h2>
          <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-3xl divide-y divide-zinc-200 overflow-hidden">
            {loading && (
              <p className="p-5"><Spinner label="Loading products…" /></p>
            )}
            {!loading && products.length === 0 && (
              <p className="p-5 text-zinc-500 text-sm">No products yet — add your first product using the form on the left.</p>
            )}
            {products.map((product) => (
              <div key={product.id} className="p-4 text-sm">
                <div className="flex items-center gap-3">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.title}
                      width={52}
                      height={52}
                      className="w-13 h-13 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-13 h-13 rounded-xl bg-white grid place-items-center text-2xl shrink-0">
                      {product.emoji || "🛍️"}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{product.title}</p>
                    <p className="text-xs text-zinc-500">
                      {product.sellerName} · Stock {product.stock}
                      {product.warrantyMonths ? ` · warranty ${product.warrantyMonths} months` : ""}
                    </p>
                  </div>
                  <span className="text-[#D97706] font-bold">{fmt(product.discountPrice ?? product.price)}</span>
                  <button onClick={() => startEdit(product)} className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200">
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => removeProduct(product)}
                    disabled={busy}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-[#EF4444] hover:bg-red-100 disabled:opacity-60"
                  >
                    {busy ? <Spinner size="sm" /> : "🗑 Delete"}
                  </button>
                </div>

                {editingId === product.id && (
                  <div className="grid sm:grid-cols-2 gap-2 mt-4">
                    <input className={inputCls} value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} placeholder="Title" />
                    <input className={inputCls} type="number" min="1" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} placeholder="Price ৳" />
                    <select className={inputCls} value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} aria-label="Edit category">
                      {CATEGORIES.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.emoji} {category.name}
                        </option>
                      ))}
                    </select>
                    <input className={inputCls} type="number" min="0" value={editForm.stock} onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })} placeholder="Stock" />
                    <input className={inputCls} type="url" value={editForm.image} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} placeholder="Image URL" />
                    <input className={inputCls} type="number" min="0" max="120" value={editForm.warrantyMonths} onChange={(e) => setEditForm({ ...editForm, warrantyMonths: e.target.value })} placeholder="Warranty months" />
                    <div className="flex gap-2 sm:col-span-2">
                      <button onClick={() => saveEdit(product)} disabled={busy} className="px-4 py-2 rounded-lg bg-[#7C3AED] font-bold disabled:opacity-60 inline-flex items-center gap-2">
                        {busy ? <><ButtonSpinner /> Saving…</> : "Save"}
                      </button>
                      <button onClick={() => setEditingId(null)} className="px-4 py-2 rounded-lg bg-zinc-100">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
