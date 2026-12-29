"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useStore } from "./store";
import { useAuth } from "./auth-provider";
import { fmt, priceOf } from "@/lib/data";
import {
  FiShoppingCart,
  FiBell,
  FiX,
  FiHome,
  FiPackage,
  FiShield,
  FiMessageCircle,
  FiHeart,
  FiMenu,
  FiGrid,
  FiSettings,
  FiLogIn,
  FiLogOut,
  FiUserPlus,
  FiBriefcase,
  FiTrash2,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappLink, WHATSAPP_NUMBER, WHATSAPP_IS_DEMO } from "./whatsapp";
import { Spinner } from "./spinner";
const MOBILE_MENU_LINKS = [
  { href: "/", label: "Home", Icon: FiHome },
  { href: "/shop", label: "Shop", Icon: FiGrid },
  { href: "/orders", label: "My Orders", Icon: FiPackage },
  { href: "/dashboard/vault", label: "Warranty Vault", Icon: FiShield },
  { href: "/wishlist", label: "Wishlist", Icon: FiHeart },
  { href: "/assistant", label: "AI Assistant", Icon: FiMessageCircle },
  { href: "/dashboard/admin", label: "Admin", Icon: FiSettings },
];
export function Nav() {
  const { cartCount, setCartOpen, notifs, markRead } = useStore();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const unread = notifs.filter((n) => !n.read).length;
  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur bg-[#F8F7FC]/85 border-b border-[#E4E4E7]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
          <button
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className="md:hidden p-2 -ml-2 rounded-full hover:bg-zinc-100"
          >
            <FiMenu size={24} />
          </button>
          <Link href="/" className="text-xl font-extrabold">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-[#D97706]">
              Chahida
            </span>
          </Link>
          <nav className="hidden md:flex gap-5 text-sm text-zinc-700 ml-4">
            <Link href="/shop" className="hover:text-zinc-900">
              Shop
            </Link>
            <Link href="/orders" className="hover:text-zinc-900">
              My Orders
            </Link>
            <Link href="/dashboard/vault" className="hover:text-zinc-900">
              Warranty Vault
            </Link>
            <Link href="/assistant" className="hover:text-zinc-900">
              AI Assistant
            </Link>
            <Link href="/wishlist" className="hover:text-zinc-900">
              Wishlist ❤️
            </Link>
            {user?.role === "ADMIN" && (
              <Link href="/dashboard/admin" className="hover:text-zinc-900">
                Admin
              </Link>
            )}
            {(user?.role === "SELLER" || user?.role === "ADMIN") && (
              <Link href="/dashboard/seller" className="hover:text-zinc-900">
                Seller Dashboard
              </Link>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2 relative">
            {user ? (
              <span className="hidden sm:flex items-center gap-2 text-sm">
                <span className="font-semibold max-w-[140px] truncate">{user.name}</span>
                <span className="text-[10px] rounded-full bg-[#7C3AED]/20 text-[#6D28D9] px-2 py-0.5 font-bold">
                  {user.role}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-zinc-700 hover:text-zinc-900 font-semibold"
                >
                  <FiLogOut size={16} /> Logout
                </button>
              </span>
            ) : (
              <Link
                href="/login"
                className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-zinc-800 hover:text-zinc-900 px-2"
              >
                <FiLogIn size={17} /> Login
              </Link>
            )}
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="hidden sm:flex items-center gap-1.5 text-[#25D366] font-semibold text-sm px-2"
            >
              <FaWhatsapp size={19} />
              {WHATSAPP_IS_DEMO ? "WhatsApp (demo)" : WHATSAPP_NUMBER}
            </a>
            <button
              aria-label="Notifications"
              onClick={() => {
                setOpen(!open);
                markRead();
              }}
              className="relative p-2 rounded-full hover:bg-zinc-100"
            >
              <FiBell size={20} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#EF4444] text-[10px] rounded-full px-1.5 py-0.5">
                  {unread}
                </span>
              )}
            </button>
            {user?.role !== "ADMIN" && (
            <button
              aria-label="Cart"
              onClick={() => setCartOpen(true)}
              className="relative p-2 rounded-full hover:bg-zinc-100"
            >
              <FiShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#7C3AED] text-[10px] rounded-full px-1.5 py-0.5">
                  {cartCount}
                </span>
              )}
            </button>
            )}
            {open && (
              <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-[#FFFFFF] border border-[#E4E4E7] rounded-2xl p-3 shadow-2xl z-50">
                <p className="font-bold text-sm mb-2">Notifications</p>
                {notifs.slice(0, 6).map((n) => (
                  <div key={n.id} className="py-2 border-t border-zinc-200 text-sm">
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-zinc-400">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="md:hidden fixed inset-0 bg-black/60 z-50"
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="md:hidden fixed left-0 top-0 h-full w-[84vw] max-w-xs bg-[#FFFFFF] border-r border-[#E4E4E7] z-50 p-5 flex flex-col"
              aria-label="Mobile menu"
            >
              <div className="flex items-center justify-between">
                <p className="text-lg font-extrabold">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-[#D97706]">
                    Chahida
                  </span>
                </p>
                <button
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-zinc-100"
                >
                  <FiX size={22} />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-1 text-[15px]">
                {MOBILE_MENU_LINKS.filter((l) => l.href !== "/dashboard/admin" || user?.role === "ADMIN").map(({ href, label, Icon }) => (
                  <Link
                    key={href + label}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-800 hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <Icon size={20} className="text-[#D97706]" />
                    {label}
                  </Link>
                ))}
                {(user?.role === "SELLER" || user?.role === "ADMIN") && (
                  <Link
                    href="/dashboard/seller"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-800 hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <FiBriefcase size={20} className="text-[#D97706]" /> Seller Dashboard
                  </Link>
                )}
                {user ? (
                  <>
                    <p className="px-3 pt-3 text-sm text-zinc-400">
                      {user.name} · <span className="font-bold text-[#6D28D9]">{user.role}</span>
                    </p>
                    <button
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-800 hover:bg-zinc-100 hover:text-zinc-900 text-left"
                    >
                      <FiLogOut size={20} className="text-[#D97706]" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-800 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <FiLogIn size={20} className="text-[#D97706]" /> Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-800 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <FiUserPlus size={20} className="text-[#D97706]" /> Register
                    </Link>
                  </>
                )}
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold text-[#25D366] hover:bg-zinc-100"
                >
                  <FaWhatsapp size={20} />
                  WhatsApp{WHATSAPP_IS_DEMO ? " (demo)" : `: ${WHATSAPP_NUMBER}`}
                </a>
              </nav>
              <p className="mt-auto text-xs text-zinc-500">Your daily needs, one address.</p>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <nav className={`md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF]/95 backdrop-blur border-t border-[#E4E4E7] grid ${user?.role === "SELLER" ? "grid-cols-6" : "grid-cols-5"} text-[11px]`}>
        {[
          ["/", FiHome, "Home"],
          ["/orders", FiPackage, "Orders"],
          ["/assistant", FiMessageCircle, "Assistant"],
          ["/dashboard/vault", FiShield, "Vault"],
        ].map(([href, Icon, label]: any) => (
          <Link key={href} href={href} className="flex flex-col items-center py-2.5 text-zinc-700">
            <Icon size={19} />
            {label}
          </Link>
        ))}
        {(user?.role === "SELLER" || user?.role === "ADMIN") && (
          <Link href={user.role === "ADMIN" ? "/dashboard/admin" : "/dashboard/seller"} className="flex flex-col items-center py-2.5 text-zinc-700">
            <FiBriefcase size={19} />
            Dashboard
          </Link>
        )}
        {user?.role !== "ADMIN" ? (
        <button
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center py-2.5 text-zinc-700 relative"
        >
          <FiShoppingCart size={19} />
          Cart
          {cartCount > 0 && (
            <span className="absolute top-1 right-4 bg-[#7C3AED] text-[10px] rounded-full px-1.5">
              {cartCount}
            </span>
          )}
        </button>
        ) : null}
      </nav>
    </>
  );
}
export function CartDrawer() {
  const { ready, cart, cartOpen, setCartOpen, setQty, cartTotal, product, catalogReady } = useStore();
  const { user } = useAuth();
  if (user?.role === "ADMIN") return null; // admin cannot buy
  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-black/60 z-[60]"
          />
          <motion.aside
            initial={{ x: 380 }}
            animate={{ x: 0 }}
            exit={{ x: 380 }}
            className="fixed right-0 top-0 h-full w-[92vw] max-w-sm bg-[#FFFFFF] border-l border-[#E4E4E7] z-[70] p-5 flex flex-col"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your Cart 🛒</h2>
              <button onClick={() => setCartOpen(false)}>
                <FiX size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-auto mt-4 space-y-3">
              {(!ready || !catalogReady) && <Spinner label="Loading cart…" />}
              {ready && catalogReady && cart.length === 0 && (
                <p className="text-zinc-400 text-sm">Your cart is empty. Add products you like.</p>
              )}
              {cart.map((i) => {
                const x = product(i.id);
                if (!x) return null;
                return (
                  <div
                    key={i.id}
                    className="flex gap-3 bg-white/80 border border-zinc-200 rounded-xl p-3"
                  >
                    {x.image ? (
                      <Image src={x.image} alt={x.title} width={56} height={56} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                    ) : (
                      <span className="grid w-14 h-14 shrink-0 place-items-center rounded-lg bg-violet-50 text-2xl" aria-label={x.title}>{x.emoji}</span>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{x.title}</p>
                      <p className="text-[#D97706] font-bold">{fmt(priceOf(x))}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          className="px-2 bg-zinc-100 rounded"
                          onClick={() => setQty(i.id, i.qty - 1)}
                        >
                          −
                        </button>
                        <span>{i.qty}</span>
                        <button
                          className="px-2 bg-zinc-100 rounded"
                          onClick={() => setQty(i.id, i.qty + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="font-bold">{fmt(priceOf(x) * i.qty)}</p>
                      <button
                        aria-label={`Remove ${x.title} from cart`}
                        title="Remove from cart"
                        onClick={() => setQty(i.id, 0)}
                        className="flex items-center gap-1 text-xs font-semibold text-[#EF4444] hover:text-red-700"
                      >
                        <FiTrash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-zinc-200 pt-4">
              <div className="flex justify-between font-bold text-lg">
                <span>Subtotal</span>
                <span>{fmt(cartTotal)}</span>
              </div>
              {cart.length === 0 ? (
                <button
                  disabled
                  className="block w-full text-center mt-3 bg-zinc-100 text-zinc-500 rounded-xl py-3 font-bold cursor-not-allowed"
                >
                  Cart is empty — add products first
                </button>
              ) : (
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="block text-center mt-3 bg-gradient-to-r from-[#7C3AED] to-[#D97706] rounded-xl py-3 font-bold"
                >
                  Checkout →
                </Link>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
export function Footer() {
  return (
    <footer className="border-t border-[#E4E4E7] mt-16 pb-24 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-4 gap-6 text-sm text-zinc-400">
        <div>
          <p className="text-zinc-900 font-extrabold text-lg">Chahida</p>
          <p>Your daily needs, one address.</p>
        </div>
        <div>
          <p className="text-zinc-900 font-bold mb-2">Payments</p>
          <p>Stripe Card • Cash on Delivery</p>
        </div>
        <div>
          <p className="text-zinc-900 font-bold mb-2">Contact</p>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-[#25D366] font-semibold"
          >
            <FaWhatsapp size={18} /> WhatsApp: {WHATSAPP_NUMBER}
            {WHATSAPP_IS_DEMO ? " (demo — real number coming soon)" : ""}
          </a>
          <p className="mt-2">Message us on WhatsApp for orders, delivery or warranty.</p>
        </div>
        <div>
          <p className="text-zinc-900 font-bold mb-2">Order updates</p>
          <p>Order confirmation by email, warranty reminders, and support on WhatsApp.</p>
        </div>
      </div>
    </footer>
  );
}
