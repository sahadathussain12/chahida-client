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
  FiMenu,
  FiGrid,
  FiSettings,
  FiLogIn,
  FiLogOut,
  FiUserPlus,
  FiBriefcase,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappLink, WHATSAPP_NUMBER, WHATSAPP_IS_DEMO } from "./whatsapp";
const MOBILE_MENU_LINKS = [
  { href: "/", label: "Home", Icon: FiHome },
  { href: "/#categories", label: "Shop / Categories", Icon: FiGrid },
  { href: "/orders", label: "My Orders", Icon: FiPackage },
  { href: "/dashboard/vault", label: "Warranty Vault", Icon: FiShield },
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
      <header className="sticky top-0 z-40 backdrop-blur bg-[#09090B]/85 border-b border-[#27272A]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
          <button
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className="md:hidden p-2 -ml-2 rounded-full hover:bg-zinc-800"
          >
            <FiMenu size={24} />
          </button>
          <Link href="/" className="text-xl font-extrabold">
            চাহিদা{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] to-[#06B6D4]">
              Chahida
            </span>
          </Link>
          <nav className="hidden md:flex gap-5 text-sm text-zinc-300 ml-4">
            <Link href="/" className="hover:text-white">
              Shop
            </Link>
            <Link href="/orders" className="hover:text-white">
              My Orders
            </Link>
            <Link href="/dashboard/vault" className="hover:text-white">
              Warranty Vault
            </Link>
            <Link href="/assistant" className="hover:text-white">
              AI Assistant
            </Link>
            <Link href="/dashboard/admin" className="hover:text-white">
              Admin
            </Link>
            {(user?.role === "SELLER" || user?.role === "ADMIN") && (
              <Link href="/dashboard/seller" className="hover:text-white">
                Seller
              </Link>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2 relative">
            {user ? (
              <span className="hidden sm:flex items-center gap-2 text-sm">
                <span className="font-semibold max-w-[140px] truncate">{user.name}</span>
                <span className="text-[10px] rounded-full bg-[#6366F1]/20 text-[#a5b4fc] px-2 py-0.5 font-bold">
                  {user.role}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-zinc-300 hover:text-white font-semibold"
                >
                  <FiLogOut size={16} /> Logout
                </button>
              </span>
            ) : (
              <Link
                href="/login"
                className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-zinc-200 hover:text-white px-2"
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
              className="relative p-2 rounded-full hover:bg-zinc-800"
            >
              <FiBell size={20} />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#EF4444] text-[10px] rounded-full px-1.5 py-0.5">
                  {unread}
                </span>
              )}
            </button>
            <button
              aria-label="Cart"
              onClick={() => setCartOpen(true)}
              className="relative p-2 rounded-full hover:bg-zinc-800"
            >
              <FiShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#6366F1] text-[10px] rounded-full px-1.5 py-0.5">
                  {cartCount}
                </span>
              )}
            </button>
            {open && (
              <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-[#111114] border border-[#27272A] rounded-2xl p-3 shadow-2xl z-50">
                <p className="font-bold text-sm mb-2">Notifications</p>
                {notifs.slice(0, 6).map((n) => (
                  <div key={n.id} className="py-2 border-t border-zinc-800 text-sm">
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
              className="md:hidden fixed left-0 top-0 h-full w-[84vw] max-w-xs bg-[#111114] border-r border-[#27272A] z-50 p-5 flex flex-col"
              aria-label="Mobile menu"
            >
              <div className="flex items-center justify-between">
                <p className="text-lg font-extrabold">
                  চাহিদা{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] to-[#06B6D4]">
                    Chahida
                  </span>
                </p>
                <button
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-zinc-800"
                >
                  <FiX size={22} />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-1 text-[15px]">
                {MOBILE_MENU_LINKS.map(({ href, label, Icon }) => (
                  <Link
                    key={href + label}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-200 hover:bg-zinc-800 hover:text-white"
                  >
                    <Icon size={20} className="text-[#06B6D4]" />
                    {label}
                  </Link>
                ))}
                {(user?.role === "SELLER" || user?.role === "ADMIN") && (
                  <Link
                    href="/dashboard/seller"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-200 hover:bg-zinc-800 hover:text-white"
                  >
                    <FiBriefcase size={20} className="text-[#06B6D4]" /> Seller Dashboard
                  </Link>
                )}
                {user ? (
                  <>
                    <p className="px-3 pt-3 text-sm text-zinc-400">
                      {user.name} · <span className="font-bold text-[#a5b4fc]">{user.role}</span>
                    </p>
                    <button
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                      }}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-200 hover:bg-zinc-800 hover:text-white text-left"
                    >
                      <FiLogOut size={20} className="text-[#06B6D4]" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-200 hover:bg-zinc-800 hover:text-white"
                    >
                      <FiLogIn size={20} className="text-[#06B6D4]" /> Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-zinc-200 hover:bg-zinc-800 hover:text-white"
                    >
                      <FiUserPlus size={20} className="text-[#06B6D4]" /> Register
                    </Link>
                  </>
                )}
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold text-[#25D366] hover:bg-zinc-800"
                >
                  <FaWhatsapp size={20} />
                  WhatsApp{WHATSAPP_IS_DEMO ? " (demo)" : `: ${WHATSAPP_NUMBER}`}
                </a>
              </nav>
              <p className="mt-auto text-xs text-zinc-500">প্রতিদিনের চাহিদা, এক ঠিকানায়।</p>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#111114]/95 backdrop-blur border-t border-[#27272A] grid grid-cols-5 text-[11px]">
        {[
          ["/", FiHome, "Home"],
          ["/orders", FiPackage, "Orders"],
          ["/assistant", FiMessageCircle, "Assistant"],
          ["/dashboard/vault", FiShield, "Vault"],
        ].map(([href, Icon, label]: any) => (
          <Link key={href} href={href} className="flex flex-col items-center py-2.5 text-zinc-300">
            <Icon size={19} />
            {label}
          </Link>
        ))}
        <button
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center py-2.5 text-zinc-300 relative"
        >
          <FiShoppingCart size={19} />
          Cart
          {cartCount > 0 && (
            <span className="absolute top-1 right-4 bg-[#6366F1] text-[10px] rounded-full px-1.5">
              {cartCount}
            </span>
          )}
        </button>
      </nav>
    </>
  );
}
export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, cartTotal, product } = useStore();
  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-black/60 z-50"
          />
          <motion.aside
            initial={{ x: 380 }}
            animate={{ x: 0 }}
            exit={{ x: 380 }}
            className="fixed right-0 top-0 h-full w-[92vw] max-w-sm bg-[#111114] border-l border-[#27272A] z-50 p-5 flex flex-col"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">আপনার কার্ট 🛒</h2>
              <button onClick={() => setCartOpen(false)}>
                <FiX size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-auto mt-4 space-y-3">
              {cart.length === 0 && (
                <p className="text-zinc-400 text-sm">কার্ট খালি। পছন্দের পণ্য যোগ করুন।</p>
              )}
              {cart.map((i) => {
                const x = product(i.id);
                if (!x) return null;
                return (
                  <div
                    key={i.id}
                    className="flex gap-3 bg-zinc-900/60 border border-zinc-800 rounded-xl p-3"
                  >
                    <Image src={x.image} alt={x.title} width={56} height={56} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{x.title}</p>
                      <p className="text-[#06B6D4] font-bold">{fmt(priceOf(x))}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          className="px-2 bg-zinc-800 rounded"
                          onClick={() => setQty(i.id, i.qty - 1)}
                        >
                          −
                        </button>
                        <span>{i.qty}</span>
                        <button
                          className="px-2 bg-zinc-800 rounded"
                          onClick={() => setQty(i.id, i.qty + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <p className="font-bold">{fmt(priceOf(x) * i.qty)}</p>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-zinc-800 pt-4">
              <div className="flex justify-between font-bold text-lg">
                <span>Subtotal</span>
                <span>{fmt(cartTotal)}</span>
              </div>
              {cart.length === 0 ? (
                <button
                  disabled
                  className="block w-full text-center mt-3 bg-zinc-800 text-zinc-500 rounded-xl py-3 font-bold cursor-not-allowed"
                >
                  কার্ট খালি — আগে পণ্য যোগ করুন
                </button>
              ) : (
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="block text-center mt-3 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] rounded-xl py-3 font-bold"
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
    <footer className="border-t border-[#27272A] mt-16 pb-24 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-4 gap-6 text-sm text-zinc-400">
        <div>
          <p className="text-white font-extrabold text-lg">চাহিদা Chahida</p>
          <p>প্রতিদিনের চাহিদা, এক ঠিকানায়।</p>
        </div>
        <div>
          <p className="text-white font-bold mb-2">Payments</p>
          <p>bKash • Nagad • Rocket • Stripe Card • Cash on Delivery</p>
        </div>
        <div>
          <p className="text-white font-bold mb-2">যোগাযোগ</p>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-[#25D366] font-semibold"
          >
            <FaWhatsapp size={18} /> WhatsApp: {WHATSAPP_NUMBER}
            {WHATSAPP_IS_DEMO ? " (demo — আসল নম্বর পরে বসবে)" : ""}
          </a>
          <p className="mt-2">অর্ডার, ডেলিভারি বা ওয়ারেন্টি — WhatsApp-এ মেসেজ করুন।</p>
        </div>
        <div>
          <p className="text-white font-bold mb-2">Automation</p>
          <p>n8n / Zapier order alerts, Airtable CRM sync, warranty reminders.</p>
        </div>
      </div>
    </footer>
  );
}
