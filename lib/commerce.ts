// Coupons + delivery zones (client mirror of chahida-server src/data/commerce.ts).
// Seeds are display fallbacks only (admin list, zone picker). A coupon can
// be APPLIED only by server validation (POST /api/coupons/validate) — there
// is deliberately no local coupon validator on the client.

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
    description: "10% off (minimum order ৳500)",
  },
  {
    code: "FREEDEL",
    type: "FREE_DELIVERY",
    value: 0,
    minOrder: 1000,
    active: true,
    description: "Free delivery (minimum order ৳1,000)",
  },
];

export const SEED_ZONES: DeliveryZone[] = [
  { id: "dhaka", name: "Dhaka", charge: 60, freeAbove: 2000 },
  { id: "chattogram", name: "Chattogram", charge: 100, freeAbove: 3000 },
  { id: "sylhet-moulvibazar", name: "Sylhet / Moulvibazar", charge: 80, freeAbove: 2500 },
  { id: "other", name: "Other districts", charge: 120, freeAbove: 3000 },
];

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
