import {
  DiscountDetails,
  DiscountType,
  OrderRecord,
  OrderStats,
  Product
} from "../types/pos";

export const DEFAULT_PIN = "1234";

export const BLOCKED_IMAGE_URLS = new Set<string>([
  "https://i.ibb.co.com/sdzSsgGQ/image.jpg"
]);

export const DEFAULT_IMAGES: Record<number, string> = {
  1: "https://i.ibb.co.com/9mhsM7JP/images-1.jpg",
  13: "https://i.ibb.co.com/35jBr8pW/images-9.jpg",
  21: "./assets/aistudio/Sanduice_7452619d.jpg",
  22: "./assets/aistudio/Pani_1_6b5a8694.jpg",
  23: "./assets/aistudio/Pani_2_6b13010b.jpg"
};

export const DEFAULT_PRODUCTS: Product[] = [
  { id: 1, name: "চিকেন বার্গার", price: 90, stock: 50, image: DEFAULT_IMAGES[1] },
  { id: 2, name: "চিকেন চিজ বার্গার", price: 80, stock: 40, image: "" },
  { id: 21, name: "স্যান্ডউইচ", price: 50, stock: 50, image: DEFAULT_IMAGES[21] },
  { id: 4, name: "পেটিজ", price: 30, stock: 100, image: "" },
  { id: 5, name: "ড্যানিশ", price: 25, stock: 45, image: "" },
  { id: 24, name: "পেস্টি কেক", price: 50, stock: 40, image: "" },
  { id: 25, name: "পিচ কেক", price: 40, stock: 40, image: "" },
  { id: 26, name: "ড্রাই কেক", price: 30, stock: 50, image: "" },
  { id: 27, name: "প্যাকেট বিস্কুট", price: 20, stock: 60, image: "" },
  { id: 18, name: "চিপস", price: 25, stock: 40, image: "" },
  { id: 28, name: "সোলা বুট", price: 30, stock: 50, image: "" },
  { id: 20, name: "দই চিড়া", price: 60, stock: 40, image: "" },
  { id: 6, name: "মিষ্টি কালোজাম", price: 30, stock: 80, image: "" },
  { id: 7, name: "মিষ্টি ল্যাংচা", price: 40, stock: 70, image: "" },
  { id: 8, name: "মিষ্টি দুধ সর", price: 50, stock: 30, image: "" },
  { id: 9, name: "জলপাই জুস", price: 40, stock: 50, image: "" },
  { id: 10, name: "মালটা জুস", price: 50, stock: 50, image: "" },
  { id: 11, name: "আমড়া জুস", price: 25, stock: 50, image: "" },
  { id: 12, name: "তেতুল জুস", price: 40, stock: 45, image: "" },
  { id: 29, name: "কোকা কোলা ক্যান", price: 50, stock: 60, image: "" },
  { id: 30, name: "মোজো ক্যান", price: 45, stock: 60, image: "" },
  { id: 13, name: "কোকা কোলা", price: 30, stock: 100, image: DEFAULT_IMAGES[13] },
  { id: 14, name: "মোজো", price: 20, stock: 120, image: "" },
  { id: 15, name: "পানি", price: 20, stock: 150, image: "" },
  { id: 22, name: "পানি ১লিঃ", price: 30, stock: 100, image: DEFAULT_IMAGES[22] },
  { id: 23, name: "পানি ২লিঃ", price: 45, stock: 80, image: DEFAULT_IMAGES[23] },
  { id: 17, name: "স্পেশাল দুধ চা", price: 50, stock: 40, image: "" },
  { id: 31, name: "মালাই দুধ চা", price: 60, stock: 40, image: "" },
  { id: 16, name: "রঙ চা", price: 10, stock: 200, image: "" },
  { id: 19, name: "কফি", price: 40, stock: 50, image: "" }
];

export const MONTH_NAMES: Record<string, string> = {
  "01": "জানুয়ারি",
  "02": "ফেব্রুয়ারি",
  "03": "মার্চ",
  "04": "এপ্রিল",
  "05": "মে",
  "06": "জুন",
  "07": "জুলাই",
  "08": "আগস্ট",
  "09": "সেপ্টেম্বর",
  "10": "অক্টোবর",
  "11": "নভেম্বর",
  "12": "ডিসেম্বর"
};

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function sanitizeImageUrl(url: unknown): string {
  const clean = typeof url === "string" ? url.trim() : "";
  if (!clean || BLOCKED_IMAGE_URLS.has(clean)) return "";
  if (clean.startsWith("/assets/")) {
    return `.${clean}`;
  }
  if (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/") ||
    clean.startsWith("./assets/")
  ) {
    return clean;
  }
  return "";
}

const NAME_ALIASES: Record<string, string> = {
  "লোকা কোলা": "কোকা কোলা",
  "লোকাকোলা": "কোকা কোলা",
  "কোকাকোলা": "কোকা কোলা",
  "মাম পানি": "পানি",
  "পটাটো চিপস": "চিপস",
  "মিষ্টি কালো জাম": "মিষ্টি কালোজাম",
  "মাল্টা জুস": "মালটা জুস",
  "পানি ১ লিঃ": "পানি ১লিঃ",
  "পানি ২ লিঃ": "পানি ২লিঃ",
  "দুধ চা স্পেশাল": "স্পেশাল দুধ চা",
  "রং চা": "রঙ চা"
};

export function normalizeName(name: string): string {
  const trimmed = name.trim();
  return NAME_ALIASES[trimmed] || trimmed;
}

export function normalizeProducts(list: unknown): Product[] {
  const rawArray: Partial<Product>[] = Array.isArray(list)
    ? list.filter(Boolean)
    : list && typeof list === "object"
      ? (Object.values(list) as Partial<Product>[]).filter(Boolean)
      : [];

  if (rawArray.length === 0) {
    return DEFAULT_PRODUCTS.map((item) => ({
      ...item,
      name: normalizeName(item.name),
      image: sanitizeImageUrl(item.image)
    }));
  }

  return rawArray.map((item, idx) => {
    const id = Number(item.id ?? idx + 1);
    const cleanUrl = sanitizeImageUrl(item.image);
    return {
      id,
      name: normalizeName(String(item.name || `পণ্য ${id}`)),
      price: Math.max(0, Number(item.price) || 0),
      stock: Math.max(0, Math.floor(Number(item.stock) || 0)),
      image: cleanUrl || sanitizeImageUrl(DEFAULT_IMAGES[id]) || ""
    };
  });
}

export function applyMenuUpdateV3(list: Product[]): {
  products: Product[];
  changed: boolean;
} {
  const remaining = list.map((p) => ({
    ...p,
    name: normalizeName(p.name)
  }));

  const usedIds = new Set<number>(remaining.map((p) => p.id));
  const allocateId = (preferredId: number): number => {
    if (!usedIds.has(preferredId)) {
      usedIds.add(preferredId);
      return preferredId;
    }
    let candidate = Math.max(32, ...Array.from(usedIds)) + 1;
    while (usedIds.has(candidate)) candidate += 1;
    usedIds.add(candidate);
    return candidate;
  };

  const ordered: Product[] = [];

  for (const template of DEFAULT_PRODUCTS) {
    const matchIdx = remaining.findIndex(
      (p) => p.name === template.name || p.id === template.id
    );
    if (matchIdx >= 0) {
      const existing = remaining.splice(matchIdx, 1)[0];
      ordered.push({
        ...existing,
        name: template.name,
        image:
          sanitizeImageUrl(existing.image) ||
          sanitizeImageUrl(template.image) ||
          ""
      });
    } else {
      ordered.push({
        ...template,
        id: allocateId(template.id),
        image: sanitizeImageUrl(template.image)
      });
    }
  }

  // Keep any extra existing products at the end
  const result = [...ordered, ...remaining];
  const changed =
    result.length !== list.length ||
    result.some(
      (p, i) =>
        !list[i] ||
        p.id !== list[i].id ||
        p.name !== list[i].name ||
        p.image !== list[i].image
    );

  return { products: result, changed };
}

export function getCurrentYearMonth(isoDateStr?: string): {
  year: string;
  month: string;
  yearMonth: string;
} {
  const d = isoDateStr ? new Date(isoDateStr) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const year = String(valid.getFullYear());
  const month = String(valid.getMonth() + 1).padStart(2, "0");
  return { year, month, yearMonth: `${year}-${month}` };
}

export function enrichOrderRecord(order: Partial<OrderRecord>): OrderRecord {
  const createdAt = order.createdAt || new Date().toISOString();
  const ym = getCurrentYearMonth(createdAt);
  const total = Math.max(0, Number(order.total) || 0);
  const due = Math.max(0, Number(order.due) || 0);
  const paid =
    order.paid !== undefined && order.paid !== null && !Number.isNaN(Number(order.paid))
      ? Math.max(0, Math.min(total, Number(order.paid)))
      : Math.max(0, total - due);

  return {
    invoice: Number(order.invoice) || 1001,
    date: order.date || new Date(createdAt).toLocaleString("bn-BD"),
    createdAt,
    year: order.year || ym.year,
    month: order.month || ym.month,
    yearMonth: order.yearMonth || ym.yearMonth,
    customer: String(order.customer || "নগদ কাস্টমার"),
    deliveryType: order.deliveryType === "Due Delivery" ? "Due Delivery" : "Cash Delivery",
    subtotal: Math.max(0, Number(order.subtotal ?? total) || 0),
    discount: Math.max(0, Number(order.discount) || 0),
    total,
    paid,
    due,
    dueSettled: Boolean(order.dueSettled),
    items: Array.isArray(order.items) ? order.items : []
  };
}

export function computeDiscountDetails(
  subtotal: number,
  type: DiscountType,
  rawVal: number
): DiscountDetails {
  const safeSub = Math.max(0, Number(subtotal) || 0);
  const val = Math.max(0, Number(rawVal) || 0);
  if (safeSub === 0 || val === 0) {
    return {
      subtotal: safeSub,
      discountAmount: 0,
      netTotal: safeSub,
      label: ""
    };
  }
  if (type === "percent") {
    const cappedPct = Math.min(100, val);
    const amt = Math.min(safeSub, Math.round((safeSub * cappedPct) / 100));
    return {
      subtotal: safeSub,
      discountAmount: amt,
      netTotal: Math.max(0, safeSub - amt),
      label: `ডিসকাউন্ট (${cappedPct}%):`
    };
  }
  const amt = Math.min(safeSub, Math.round(val));
  return {
    subtotal: safeSub,
    discountAmount: amt,
    netTotal: Math.max(0, safeSub - amt),
    label: "ডিসকাউন্ট (৳):"
  };
}

export function summarizeOrders(list: OrderRecord[]): OrderStats {
  const totalSales = list.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const totalDue = list.reduce((sum, s) => sum + (Number(s.due) || 0), 0);
  const cashReceived = list.reduce((sum, s) => {
    if (s.paid !== undefined && s.paid !== null && !Number.isNaN(Number(s.paid))) {
      return sum + Number(s.paid);
    }
    return sum + Math.max(0, (Number(s.total) || 0) - (Number(s.due) || 0));
  }, 0);
  return { totalSales, cashReceived, totalDue };
}

export function validateCartAgainstProducts(
  cart: Record<number, number>,
  products: Product[]
): Record<number, number> {
  const next: Record<number, number> = {};
  for (const [idStr, qty] of Object.entries(cart)) {
    const id = Number(idStr);
    const prod = products.find((p) => p.id === id);
    if (!prod || prod.stock <= 0 || qty <= 0) continue;
    next[id] = Math.min(qty, prod.stock);
  }
  return next;
}

export function compressImageFile(
  file: File,
  maxSize = 720,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
