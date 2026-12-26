"use client";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CATEGORIES, Product, Order, priceOf } from "@/lib/data";
import { CatalogSource, Category, fetchCatalog } from "@/lib/catalog";
import { toast } from "react-toastify";
import { apiFetch } from "@/lib/api";
type CartItem = { id: string; qty: number };
type Ctx = {
  /** false until cart/orders are loaded from localStorage (avoid empty flash) */
  ready: boolean;
  /** DB catalog from GET /api/products (seller products included).
      Static PRODUCTS appear here only when the server is unreachable. */
  catalog: Product[];
  categories: Category[];
  /** false until the first catalog fetch settles (server or offline) */
  catalogReady: boolean;
  catalogSource: CatalogSource;
  /** Re-fetch the catalog (e.g. after a seller/admin product change) */
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  add: (id: string) => void;
  setQty: (id: string, q: number) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (b: boolean) => void;
  orders: Order[];
  saveOrder: (o: Order) => void;
  updateOrder: (n: string, patch: Partial<Order>) => void;
  notifs: { id: string; title: string; body: string; read: boolean }[];
  notify: (t: string, b: string) => void;
  markRead: () => void;
  cartTotal: number;
  cartCount: number;
  wishlist: string[];
  toggleWish: (id: string) => void;
  isWished: (id: string) => boolean;
  product: (id: string) => Product | undefined;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifs, setNotifs] = useState<Ctx["notifs"]>([
    { id: "w", title: "Welcome to Chahida 🎉", body: "Your daily needs, one address.", read: false },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [catalogSource, setCatalogSource] = useState<CatalogSource>("loading");
  const catalogReady = catalogSource !== "loading";
  const catalogFetch = useRef<Promise<void> | null>(null);

  // Load the DB catalog once, then prune cart/wishlist ids that no longer
  // exist in it (deleted products). Ids are kept untouched until the
  // catalog is known, so seller products in a saved cart survive reloads.
  const loadCatalog = useCallback(() => {
    if (catalogFetch.current) return catalogFetch.current;
    const run = fetchCatalog()
      .then(({ products, categories: cats, source }) => {
        setCatalog(products);
        setCategories(cats);
        setCatalogSource(source);
        const ids = new Set(products.map((p) => p.id));
        setCart((c) => c.filter((i) => ids.has(i.id)));
        setWishlist((w) => w.filter((id) => ids.has(id)));
      })
      .finally(() => {
        catalogFetch.current = null;
      });
    catalogFetch.current = run;
    return run;
  }, []);

  useEffect(() => {
    try {
      const savedCart: CartItem[] = JSON.parse(localStorage.getItem("chahida-cart") || "[]");
      setCart(
        Array.isArray(savedCart)
          ? savedCart.filter((i) => i && typeof i.id === "string" && i.qty > 0)
          : [],
      );
      setOrders(JSON.parse(localStorage.getItem("chahida-orders") || "[]"));
      const savedWish: string[] = JSON.parse(localStorage.getItem("chahida-wishlist") || "[]");
      setWishlist(Array.isArray(savedWish) ? savedWish.filter((id) => typeof id === "string") : []);
    } catch {}
    setReady(true);
    loadCatalog();
    // Server notifications are login-only (own + admin alerts); guests keep
    // the local welcome notification.
    if (localStorage.getItem("chahida-token"))
      apiFetch("/api/notifications")
        .then((d) => {
          if (d.notifications?.length)
            setNotifs(d.notifications.map((n: any) => ({ id: n.id, title: n.title, body: n.body, read: !!n.isRead })));
        })
        .catch(() => {});
  }, [loadCatalog]);
  // Never write before the load above, or the initial [] would wipe saved data.
  useEffect(() => {
    if (ready) localStorage.setItem("chahida-cart", JSON.stringify(cart));
  }, [cart, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem("chahida-orders", JSON.stringify(orders));
  }, [orders, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem("chahida-wishlist", JSON.stringify(wishlist));
  }, [wishlist, ready]);
  const toggleWish = (id: string) => {
    const has = wishlist.includes(id);
    setWishlist(has ? wishlist.filter((x) => x !== id) : [...wishlist, id]);
    toast.success(has ? "Removed from wishlist" : "Added to wishlist ❤️");
  };
  // Cart/wishlist/checkout all resolve against the fetched catalog,
  // never the static list directly.
  const product = (id: string) => catalog.find((x) => x.id === id);
  const add = (id: string) => {
    setCart((c) => {
      const f = c.find((x) => x.id === id);
      return f
        ? c.map((x) => (x.id === id ? { ...x, qty: x.qty + 1 } : x))
        : [...c, { id, qty: 1 }];
    });
    toast.success("Added to cart 🛒");
  };
  const setQty = (id: string, q: number) =>
    setCart((c) =>
      q <= 0 ? c.filter((x) => x.id !== id) : c.map((x) => (x.id === id ? { ...x, qty: q } : x)),
    );
  const notify = (title: string, body: string) =>
    setNotifs((n) => [{ id: Math.random().toString(36).slice(2), title, body, read: false }, ...n]);
  const value: Ctx = {
    ready,
    catalog,
    categories,
    catalogReady,
    catalogSource,
    refreshCatalog: loadCatalog,
    cart,
    add,
    setQty,
    clearCart: () => setCart([]),
    wishlist,
    toggleWish,
    isWished: (id: string) => wishlist.includes(id),
    cartOpen,
    setCartOpen,
    orders,
    saveOrder: (o) => setOrders((x) => [o, ...x.filter((p) => p.orderNumber !== o.orderNumber)]),
    updateOrder: (n, patch) =>
      setOrders((x) => x.map((o) => (o.orderNumber === n ? { ...o, ...patch } : o))),
    notifs,
    notify,
    markRead: () => {
      notifs.filter((x) => !x.read && x.id !== "w").forEach((x) => apiFetch(`/api/notifications/${x.id}/read`, { method: "PATCH" }).catch(() => {}));
      setNotifs(notifs.map((x) => ({ ...x, read: true })));
    },
    cartTotal: cart.reduce((s, i) => s + (product(i.id) ? priceOf(product(i.id)!) * i.qty : 0), 0),
    cartCount: cart.reduce((s, i) => s + i.qty, 0),
    product,
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
