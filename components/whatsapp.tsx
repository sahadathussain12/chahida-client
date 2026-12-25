"use client";
import { FaWhatsapp } from "react-icons/fa";
// WhatsApp contact. Real number comes from NEXT_PUBLIC_WHATSAPP_NUMBER
// (Sahadat will provide it later). Until then a clearly-demo placeholder
// number is used — never his personal number.
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8801XXXXXXXXX";
export const WHATSAPP_IS_DEMO = !process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
export const whatsappLink = (msg = "আসসালামু আলাইকুম! আমি চাহিদা থেকে অর্ডার করতে চাই।") =>
  `https://wa.me/${WHATSAPP_NUMBER.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(msg)}`;
export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp-এ অর্ডার করুন"
      className="fixed bottom-20 md:bottom-6 left-4 z-50 flex items-center gap-2 bg-[#25D366] hover:bg-[#1eb856] text-white font-bold rounded-full pl-3.5 pr-4 py-3 shadow-2xl shadow-emerald-950/60"
    >
      <FaWhatsapp size={24} />
      <span className="text-sm hidden sm:inline">
        WhatsApp অর্ডার{WHATSAPP_IS_DEMO ? " (demo)" : ""}
      </span>
    </a>
  );
}
