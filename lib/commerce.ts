// Coupons + delivery zones (client mirror of chahida-server src/data/commerce.ts).
// Checkout/admin fetch from the server first and fall back to these seeds
// when the server is offline, so the preview always works.

export type CouponType = "PERCENT" | "FLAT" | "FREE_DELIVERY";

export interface Coupon {
  code: string;
  type: CouponType;
  value: number; // percent or flat ৳; 0 for FREE_DELIVERY
  minOrder: number;
  expiresAt?: string;
  active: boolean;
  description?: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  charge: number;
  freeAbove: number | null;
}

export const SEED_COUPONS: Coupon[] = [
  {
    code: "WELCOME10",
    type: "PERCENT",
    value: 10,
    minOrder: 500,
    active: true,
    description: "10% ছাড় (সর্বনিম্ন ৳500)",
  },
  {
    code: "FREEDEL",
    type: "FREE_DELIVERY",
    value: 0,
    minOrder: 1000,
    active: true,
    description: "Free delivery (সর্বনিম্ন ৳1,000)",
  },
];

export const SEED_ZONES: DeliveryZone[] = [
  { id: "dhaka", name: "Dhaka / ঢাকা", charge: 60, freeAbove: 2000 },
  { id: "chattogram", name: "Chattogram / চট্টগ্রাম", charge: 100, freeAbove: 3000 },
  { id: "sylhet-moulvibazar", name: "Sylhet / Moulvibazar — সিলেট / মৌলভীবাজার", charge: 80, freeAbove: 2500 },
  { id: "other", name: "Other districts / অন্যান্য জেলা", charge: 120, freeAbove: 3000 },
];

export interface CouponResult {
  valid: boolean;
  error?: string;
  coupon?: Coupon;
  discount?: number;
  freeDelivery?: boolean;
}

// Local validation (same rules as server) for offline preview.
export function validateCouponLocal(
  coupons: Coupon[],
  code: string,
  subtotal: number,
): CouponResult {
  const coupon = coupons.find((c) => c.code === code.trim().toUpperCase());
  if (!coupon) return { valid: false, error: "Coupon পাওয়া যায়নি" };
  if (!coupon.active) return { valid: false, error: "Coupon active নেই" };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now())
    return { valid: false, error: "Coupon-এর মেয়াদ শেষ" };
  if (subtotal < coupon.minOrder)
    return { valid: false, error: `এই coupon-এর জন্য সর্বনিম্ন অর্ডার ৳${coupon.minOrder}` };
  const discount =
    coupon.type === "PERCENT"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.type === "FLAT"
        ? Math.min(coupon.value, subtotal)
        : 0;
  return { valid: true, coupon, discount, freeDelivery: coupon.type === "FREE_DELIVERY" };
}

// Delivery charge: free at/above freeAbove, or with a FREE_DELIVERY coupon.
export function deliveryCharge(
  zone: DeliveryZone | undefined,
  subtotal: number,
  freeDeliveryCoupon = false,
) {
  if (!zone || freeDeliveryCoupon) return 0;
  if (zone.freeAbove !== null && subtotal >= zone.freeAbove) return 0;
  return zone.charge;
}
