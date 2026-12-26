"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { PRODUCTS, Product, Order, priceOf } from "@/lib/data";
import { toast } from "react-toastify";
import { apiFetch } from "@/lib/api";
type CartItem = { id: string; qty: number };
type Ctx = {
  /** false until cart/orders are loaded from localStorage (avoid empty flash) */
  ready: boolean;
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
  useEffect(() => {
    try {
      // Drop stale cart items whose product no longer exists in the catalog.
      const savedCart: CartItem[] = JSON.parse(localStorage.getItem("chahida-cart") || "[]");
      setCart(savedCart.filter((i) => PRODUCTS.some((p) => p.id === i.id) && i.qty > 0));
      setOrders(JSON.parse(localStorage.getItem("chahida-orders") || "[]"));
      const savedWish: string[] = JSON.parse(localStorage.getItem("chahida-wishlist") || "[]");
      setWishlist(savedWish.filter((id) => PRODUCTS.some((x) => x.id === id)));
    } catch {}
    setReady(true);
    // Server notifications are login-only (own + admin alerts); guests keep
    // the local welcome notification.
    if (localStorage.getItem("chahida-token"))
      apiFetch("/api/notifications")
        .then((d) => {
          if (d.notifications?.length)
            setNotifs(d.notifications.map((n: any) => ({ id: n.id, title: n.title, body: n.body, read: !!n.isRead })));
        })
        .catch(() => {});
  }, []);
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
  const product = (id: string) => PRODUCTS.find((x) => x.id === id);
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
    saveOrder: (o) => setOrders((x) => [o, ...x]),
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
