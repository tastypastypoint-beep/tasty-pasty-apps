import { KitchenOrder, KitchenOrderStatus, OrderRecord } from "../types/pos";
import { enrichOrderRecord } from "../utils/posHelpers";

const FIREBASE_DB_URL =
  "https://tasty-pasty-default-rtdb.asia-southeast1.firebasedatabase.app";
const ROOT_PATH = "tastyPastyPoint";

export const STORAGE_KEYS = {
  stock: "pos_stock",
  sales: "pos_sales",
  archiveSales: "pos_archive_sales",
  dueOrders: "pos_due_orders",
  invoiceSeq: "pos_invoice_seq",
  paymentQr: "pos_payment_qr",
  adminPin: "pos_admin_pin",
  kitchenOrders: "pos_kitchen_orders"
} as const;

export async function dbWrite<T>(subPath: string, payload: T): Promise<boolean> {
  if (!FIREBASE_DB_URL || window.location.protocol === "file:") return false;
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${ROOT_PATH}/${subPath}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function dbRead<T>(subPath: string): Promise<T | null> {
  if (!FIREBASE_DB_URL || window.location.protocol === "file:") return null;
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/${ROOT_PATH}/${subPath}.json`, {
      cache: "no-store"
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function mergeOrdersByInvoice(
  localOrders: OrderRecord[],
  remoteOrders: unknown
): OrderRecord[] {
  const remoteArr = Array.isArray(remoteOrders)
    ? remoteOrders.filter(Boolean).map((o) => enrichOrderRecord(o))
    : [];

  const merged = new Map<number, OrderRecord>();

  for (const ord of remoteArr) {
    merged.set(ord.invoice, ord);
  }

  for (const local of localOrders) {
    const existing = merged.get(local.invoice);
    if (!existing) {
      merged.set(local.invoice, local);
    } else {
      // Preserve settled status if either side settled the due order
      const isSettled = Boolean(existing.dueSettled || local.dueSettled);
      if (isSettled) {
        merged.set(local.invoice, {
          ...existing,
          ...local,
          paid: Math.max(existing.paid, local.paid),
          due: 0,
          dueSettled: true,
          deliveryType: "Cash Delivery"
        });
      } else {
        merged.set(local.invoice, local);
      }
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.invoice - b.invoice);
}

export function normalizeKitchenOrder(raw: Partial<KitchenOrder>): KitchenOrder {
  const createdAt = raw.createdAt || new Date().toISOString();
  const validStatuses: KitchenOrderStatus[] = [
    "pending",
    "preparing",
    "ready",
    "served"
  ];
  const status = validStatuses.includes(raw.status as KitchenOrderStatus)
    ? (raw.status as KitchenOrderStatus)
    : "pending";

  return {
    invoice: Number(raw.invoice) || 1001,
    date: raw.date || new Date(createdAt).toLocaleString("bn-BD"),
    createdAt,
    updatedAt: raw.updatedAt || createdAt,
    completedAt: raw.completedAt,
    customer: String(raw.customer || "নগদ কাস্টমার"),
    deliveryType:
      raw.deliveryType === "Due Delivery" ? "Due Delivery" : "Cash Delivery",
    note: typeof raw.note === "string" ? raw.note.trim() : "",
    status,
    items: Array.isArray(raw.items) ? raw.items : []
  };
}

export function mergeKitchenOrders(
  localOrders: KitchenOrder[],
  remoteOrders: unknown
): KitchenOrder[] {
  const remoteArr = Array.isArray(remoteOrders)
    ? remoteOrders.filter(Boolean).map((o) => normalizeKitchenOrder(o))
    : [];

  const merged = new Map<number, KitchenOrder>();
  for (const ord of remoteArr) {
    merged.set(ord.invoice, ord);
  }

  for (const local of localOrders) {
    const existing = merged.get(local.invoice);
    if (!existing) {
      merged.set(local.invoice, local);
    } else {
      const localTime = Date.parse(local.updatedAt || local.createdAt) || 0;
      const remoteTime = Date.parse(existing.updatedAt || existing.createdAt) || 0;
      merged.set(local.invoice, localTime >= remoteTime ? local : existing);
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.invoice - b.invoice);
}

export async function pushKitchenOrderToCloud(
  localOrders: KitchenOrder[],
  newOrder: KitchenOrder
): Promise<{ orders: KitchenOrder[]; synced: boolean }> {
  const remote = await dbRead<unknown>("kitchenOrders");
  const base = remote ? mergeKitchenOrders(localOrders, remote) : localOrders;
  const next = [...base.filter((o) => o.invoice !== newOrder.invoice), newOrder].sort(
    (a, b) => a.invoice - b.invoice
  );
  const synced = await dbWrite("kitchenOrders", next);
  return { orders: next, synced };
}

export async function updateKitchenStatusInCloud(
  localOrders: KitchenOrder[],
  invoice: number,
  nextStatus: KitchenOrderStatus
): Promise<{ orders: KitchenOrder[]; synced: boolean }> {
  const remote = await dbRead<unknown>("kitchenOrders");
  const base = remote ? mergeKitchenOrders(localOrders, remote) : localOrders;
  const nowIso = new Date().toISOString();
  const next = base.map((o) =>
    o.invoice === invoice
      ? {
          ...o,
          status: nextStatus,
          updatedAt: nowIso,
          completedAt: nextStatus === "served" ? nowIso : o.completedAt
        }
      : o
  );
  const synced = await dbWrite("kitchenOrders", next);
  return { orders: next, synced };
}

export async function clearServedKitchenOrdersInCloud(
  localOrders: KitchenOrder[]
): Promise<{ orders: KitchenOrder[]; synced: boolean }> {
  const remote = await dbRead<unknown>("kitchenOrders");
  const base = remote ? mergeKitchenOrders(localOrders, remote) : localOrders;
  const next = base.filter((o) => o.status !== "served");
  const synced = await dbWrite("kitchenOrders", next);
  return { orders: next, synced };
}

export async function reserveNextInvoiceNumber(localSeq: number): Promise<number> {
  const remoteSeq = await dbRead<number>("invoiceSeq");
  const baseSeq =
    typeof remoteSeq === "number" && remoteSeq >= 1001
      ? Math.max(localSeq, remoteSeq)
      : localSeq;
  return baseSeq;
}
