"use client";
import { FaWhatsapp } from "react-icons/fa";
// WhatsApp contact. Real number comes from NEXT_PUBLIC_WHATSAPP_NUMBER
// (Sahadat will provide it later). Until then a clearly-demo placeholder
// number is used — never his personal number.
const RAW_WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/[^0-9]/g, "");
export const WHATSAPP_NUMBER = RAW_WHATSAPP.length >= 11 ? RAW_WHATSAPP : "8801XXXXXXXXX";
export const WHATSAPP_IS_DEMO = RAW_WHATSAPP.length < 11;
export const whatsappLink = (msg = "Assalamu Alaikum! I want to order from Chahida.") =>
  `https://wa.me/${WHATSAPP_NUMBER.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(msg)}`;
export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noreferrer"
      aria-label="Order on WhatsApp"
      className="fixed bottom-20 md:bottom-6 left-4 z-50 flex items-center gap-2 bg-[#25D366] hover:bg-[#1eb856] text-white font-bold rounded-full pl-3.5 pr-4 py-3 shadow-2xl shadow-emerald-200/60"
    >
      <FaWhatsapp size={24} />
      <span className="text-sm hidden sm:inline">
        WhatsApp Order{WHATSAPP_IS_DEMO ? " (demo)" : ""}
      </span>
    </a>
  );
}
