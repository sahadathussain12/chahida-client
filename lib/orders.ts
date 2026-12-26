// "My orders" from the server account (GET /api/orders/mine, login token
// required). Contract: { orders: [...], page, limit, total } — coded
// defensively so { orders, pagination: {page,limit,total}, total }, a bare
// array, or { data: [...] } all work.
import { apiFetch } from "./api";
import { Order } from "./data";

export interface MyOrdersPage {
  orders: Order[];
  page: number;
  limit: number;
  total: number;
}

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/** Defensive shape-check so a partial server row can never crash the UI. */
export function normalizeOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const orderNumber = str(r.orderNumber) || str(r.id);
  if (!orderNumber) return null;
  const items = Array.isArray(r.items)
    ? r.items.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const i = item as Record<string, unknown>;
        return [
          {
            id: str(i.id) || str(i.productId),
            title: str(i.title, "Product"),
            qty: Math.max(1, Math.trunc(num(i.qty, 1))),
            price: Math.max(0, num(i.price)),
            warrantyMonths: Math.max(0, Math.trunc(num(i.warrantyMonths))),
          },
        ];
      })
    : [];
  const created = str(r.createdAt);
  return {
    orderNumber,
    customerName: str(r.customerName),
    customerPhone: str(r.customerPhone),
    customerEmail: str(r.customerEmail),
    items,
    totalAmount: num(r.totalAmount),
    shippingFee: num(r.shippingFee),
    couponCode: str(r.couponCode) || undefined,
    discountAmount: r.discountAmount === undefined ? undefined : num(r.discountAmount),
    zone: str(r.zone),
    deliveryAddress: str(r.deliveryAddress),
    paymentMethod: str(r.paymentMethod, "COD"),
    paymentStatus: str(r.paymentStatus, "UNPAID"),
    orderStatus: str(r.orderStatus, "PENDING"),
    transactionId: str(r.transactionId) || undefined,
    userId: str(r.userId) || undefined,
    idempotencyKey: str(r.idempotencyKey),
    createdAt:
      created && !Number.isNaN(Date.parse(created)) ? created : new Date(0).toISOString(),
  };
}

export async function fetchMyOrders(page = 1, limit = 50): Promise<MyOrdersPage> {
  // apiFetch attaches the login token; guests never call this.
  const data: unknown = await apiFetch(`/api/orders/mine?page=${page}&limit=${limit}`);
  const rows: unknown = Array.isArray(data)
    ? data
    : ((data as { orders?: unknown; data?: unknown } | null)?.orders ??
      (data as { data?: unknown } | null)?.data);
  const orders = Array.isArray(rows)
    ? rows.flatMap((row) => {
        const o = normalizeOrder(row);
        return o ? [o] : [];
      })
    : [];
  const meta = (data ?? {}) as {
    page?: unknown;
    limit?: unknown;
    total?: unknown;
    pagination?: { page?: unknown; limit?: unknown; total?: unknown };
  };
  const pg = meta.pagination ?? {};
  return {
    orders,
    page: Math.max(1, Math.trunc(num(meta.page ?? pg.page, page))),
    limit: Math.max(1, Math.trunc(num(meta.limit ?? pg.limit, limit))),
    // Bare-array responses have no total: everything arrived in one page.
    total: Math.max(orders.length, Math.trunc(num(meta.total ?? pg.total, orders.length))),
  };
}

/**
 * Merge account (server) orders with orders saved on this device.
 * Server copy wins on duplicates; newest first.
 */
export function mergeOrders(server: Order[], local: Order[]): Order[] {
  const seen = new Set(server.map((o) => o.orderNumber));
  return [...server, ...local.filter((o) => !seen.has(o.orderNumber))].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}
