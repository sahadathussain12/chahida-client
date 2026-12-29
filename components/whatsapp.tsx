"use client";
import { FaWhatsapp } from "react-icons/fa";
// WhatsApp contact. Real number comes from NEXT_PUBLIC_WHATSAPP_NUMBER.
// wa.me links need full international format with no leading 0, so accept
// the number however it was entered in env — local 01XXXXXXXXX, bare
// 1XXXXXXXXX, +8801XXXXXXXXX or 8801XXXXXXXXX — and normalize all of them
// to 8801XXXXXXXXX before building any link or display value. Anything
// that is not a valid Bangladeshi mobile falls back to the demo number.
export function normalizeWhatsApp(raw: string): string {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  let normalized = digits;
  if (/^01[3-9]\d{8}$/.test(digits)) normalized = `880${digits.slice(1)}`;
  else if (/^1[3-9]\d{8}$/.test(digits)) normalized = `880${digits}`;
  return /^8801[3-9]\d{8}$/.test(normalized) ? normalized : "";
}
const NORMALIZED_WHATSAPP = normalizeWhatsApp(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "");
export const WHATSAPP_NUMBER = NORMALIZED_WHATSAPP || "8801XXXXXXXXX";
export const WHATSAPP_IS_DEMO = !NORMALIZED_WHATSAPP;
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
