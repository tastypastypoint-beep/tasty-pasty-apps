import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckoutModal,
  ReceiptModal,
  ReceiptSheet
} from "./components/CheckoutAndReceiptModals";
import {
  ConfirmModal,
  PinModal,
  ToastStack
} from "./components/FeedbackOverlays";
import { OrderPanel } from "./components/OrderPanel";
import {
  DueModal,
  PaymentModal,
  ReportModal,
  SeparateAppsModal
} from "./components/OperationsModals";
import { PosHeader } from "./components/PosHeader";
import { ProductGrid } from "./components/ProductGrid";
import {
  AddProductModal,
  PriceModal,
  StockModal
} from "./components/ProductModals";
import {
  STORAGE_KEYS,
  dbRead,
  dbWrite,
  mergeOrdersByInvoice,
  normalizeKitchenOrder,
  pushKitchenOrderToCloud,
  reserveNextInvoiceNumber
} from "./services/firebaseSync";
import {
  ConfirmDialogOptions,
  DeliveryType,
  DiscountType,
  KitchenOrder,
  OrderItem,
  OrderRecord,
  PaymentProvider,
  PaymentQr,
  Product,
  SyncStatusMode,
  ToastMessage
} from "./types/pos";
import {
  DEFAULT_IMAGES,
  DEFAULT_PIN,
  DEFAULT_PRODUCTS,
  applyMenuUpdateV3,
  computeDiscountDetails,
  enrichOrderRecord,
  getCurrentYearMonth,
  normalizeName,
  normalizeProducts,
  safeJsonParse,
  sanitizeImageUrl,
  validateCartAgainstProducts
} from "./utils/posHelpers";

interface PinPromptRequest {
  title: string;
  desc: string;
  placeholder: string;
  validator: (val: string) => { ok: boolean; message?: string };
  resolve: (val: string | null) => void;
}

interface ConfirmPromptRequest {
  options: ConfirmDialogOptions;
  resolve: (ok: boolean) => void;
}

export default function App() {
  const [adminPin, setAdminPin] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.adminPin) || DEFAULT_PIN
  );

  const [paymentQr, setPaymentQr] = useState<PaymentQr>(() => {
    const saved = safeJsonParse<Partial<PaymentQr>>(
      localStorage.getItem(STORAGE_KEYS.paymentQr),
      {}
    );
    return {
      bkash: typeof saved.bkash === "string" ? saved.bkash : "",
      nagad: typeof saved.nagad === "string" ? saved.nagad : ""
    };
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const base = normalizeProducts(
      safeJsonParse(localStorage.getItem(STORAGE_KEYS.stock), null)
    );
    if (!localStorage.getItem("pos_menu_v3_migrated")) {
      const migrated = applyMenuUpdateV3(base);
      localStorage.setItem("pos_menu_v3_migrated", "1");
      localStorage.setItem(STORAGE_KEYS.stock, JSON.stringify(migrated.products));
      return migrated.products;
    }
    return base;
  });

  const [sales, setSales] = useState<OrderRecord[]>(() =>
    safeJsonParse<Partial<OrderRecord>[]>(
      localStorage.getItem(STORAGE_KEYS.sales),
      []
    ).map(enrichOrderRecord)
  );

  const [archiveSales, setArchiveSales] = useState<OrderRecord[]>(() =>
    safeJsonParse<Partial<OrderRecord>[]>(
      localStorage.getItem(STORAGE_KEYS.archiveSales),
      []
    ).map(enrichOrderRecord)
  );

  const [dueOrders, setDueOrders] = useState<OrderRecord[]>(() =>
    safeJsonParse<Partial<OrderRecord>[]>(
      localStorage.getItem(STORAGE_KEYS.dueOrders),
      []
    ).map(enrichOrderRecord)
  );

  const [kitchenOrders, setKitchenOrders] = useState<KitchenOrder[]>(() =>
    safeJsonParse<Partial<KitchenOrder>[]>(
      localStorage.getItem(STORAGE_KEYS.kitchenOrders),
      []
    ).map(normalizeKitchenOrder)
  );

  const [invoiceSeq, setInvoiceSeq] = useState<number>(() =>
    Math.max(1001, Number(localStorage.getItem(STORAGE_KEYS.invoiceSeq) || "1001"))
  );

  const [cart, setCart] = useState<Record<number, number>>({});
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("cash");
  const [discountType, setDiscountType] = useState<DiscountType>("amount");
  const [discountRawValue, setDiscountRawValue] = useState<string>("");
  const [syncStatus, setSyncStatus] = useState<SyncStatusMode>("local");

  const [addProductOpen, setAddProductOpen] = useState(false);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastReceiptOrder, setLastReceiptOrder] = useState<OrderRecord | null>(null);
  const [dueModalOpen, setDueModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [separateAppsOpen, setSeparateAppsOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);
  const [pinRequest, setPinRequest] = useState<PinPromptRequest | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmPromptRequest | null>(
    null
  );

  const showToast = useCallback(
    (text: string, variant: ToastMessage["variant"] = "info") => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev, { id, text, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openPinPrompt = useCallback(
    (opts: {
      title: string;
      desc: string;
      placeholder?: string;
      validator: (val: string) => { ok: boolean; message?: string };
    }): Promise<string | null> => {
      return new Promise((resolve) => {
        setPinRequest({
          title: opts.title,
          desc: opts.desc,
          placeholder: opts.placeholder || "****",
          validator: opts.validator,
          resolve
        });
      });
    },
    []
  );

  const verifyPin = useCallback(
    async (purposeText: string): Promise<boolean> => {
      const res = await openPinPrompt({
        title: "🔐 পিন যাচাই",
        desc: `${purposeText} করতে পিন লিখুন:`,
        placeholder: "****",
        validator: (val) =>
          val === adminPin
            ? { ok: true }
            : { ok: false, message: "ভুল পিন! আবার চেষ্টা করুন।" }
      });
      return res !== null;
    },
    [adminPin, openPinPrompt]
  );

  const openConfirm = useCallback(
    (options: ConfirmDialogOptions): Promise<boolean> => {
      return new Promise((resolve) => {
        setConfirmRequest({ options, resolve });
      });
    },
    []
  );

  const persistProducts = useCallback((nextProducts: Product[]) => {
    setProducts(nextProducts);
    setCart((prev) => validateCartAgainstProducts(prev, nextProducts));
    localStorage.setItem(STORAGE_KEYS.stock, JSON.stringify(nextProducts));
    dbWrite("products", nextProducts).then((ok) => {
      if (ok) setSyncStatus("live");
    });
  }, []);

  const persistSalesAndArchive = useCallback(
    (nextSales: OrderRecord[], nextArchive: OrderRecord[]) => {
      const enrichedSales = nextSales.map(enrichOrderRecord);
      const enrichedArchive = nextArchive.map(enrichOrderRecord);
      setSales(enrichedSales);
      setArchiveSales(enrichedArchive);
      localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(enrichedSales));
      localStorage.setItem(
        STORAGE_KEYS.archiveSales,
        JSON.stringify(enrichedArchive)
      );
      dbWrite("orders", enrichedSales).then((ok) => {
        if (ok) setSyncStatus("live");
      });
      dbWrite("archiveSales", enrichedArchive);
    },
    []
  );

  const persistDueOrders = useCallback((nextDue: OrderRecord[]) => {
    setDueOrders(nextDue);
    localStorage.setItem(STORAGE_KEYS.dueOrders, JSON.stringify(nextDue));
    dbWrite("dueOrders", nextDue).then((ok) => {
      if (ok) setSyncStatus("live");
    });
  }, []);

  const persistInvoiceSeq = useCallback((nextSeq: number) => {
    setInvoiceSeq(nextSeq);
    localStorage.setItem(STORAGE_KEYS.invoiceSeq, String(nextSeq));
    dbWrite("invoiceSeq", nextSeq);
  }, []);

  const persistPaymentQr = useCallback((nextQr: PaymentQr) => {
    setPaymentQr(nextQr);
    localStorage.setItem(STORAGE_KEYS.paymentQr, JSON.stringify(nextQr));
    dbWrite("paymentQr", nextQr).then((ok) => {
      if (ok) setSyncStatus("live");
    });
  }, []);

  const applySyncedKitchenOrders = useCallback((rawList: unknown) => {
    const normalized = Array.isArray(rawList)
      ? rawList.filter(Boolean).map((o) => normalizeKitchenOrder(o))
      : [];
    setKitchenOrders(normalized);
    localStorage.setItem(STORAGE_KEYS.kitchenOrders, JSON.stringify(normalized));
  }, []);

  const syncKitchenOnly = useCallback(async () => {
    const remoteKitchen = await dbRead<unknown>("kitchenOrders");
    if (remoteKitchen !== null) {
      applySyncedKitchenOrders(remoteKitchen);
      setSyncStatus("live");
    }
  }, [applySyncedKitchenOrders]);

  const hydrateFromFirebase = useCallback(async () => {
    const [
      remoteQr,
      remoteProducts,
      remotePin,
      remoteOrders,
      remoteArchive,
      remoteDue,
      remoteSeq,
      remoteKitchen
    ] = await Promise.all([
      dbRead<Partial<PaymentQr>>("paymentQr"),
      dbRead<unknown>("products"),
      dbRead<string>("adminPin"),
      dbRead<unknown>("orders"),
      dbRead<unknown>("archiveSales"),
      dbRead<unknown>("dueOrders"),
      dbRead<number>("invoiceSeq"),
      dbRead<unknown>("kitchenOrders")
    ]);

    let anySuccess = false;

    if (remoteQr && typeof remoteQr === "object") {
      anySuccess = true;
      setPaymentQr((prev) => {
        const next: PaymentQr = {
          bkash: typeof remoteQr.bkash === "string" ? remoteQr.bkash : prev.bkash,
          nagad: typeof remoteQr.nagad === "string" ? remoteQr.nagad : prev.nagad
        };
        localStorage.setItem(STORAGE_KEYS.paymentQr, JSON.stringify(next));
        return next;
      });
    }

    if (remoteProducts) {
      anySuccess = true;
      let normalized = normalizeProducts(remoteProducts);
      if (!localStorage.getItem("pos_menu_v3_remote_synced")) {
        const migrated = applyMenuUpdateV3(normalized);
        normalized = migrated.products;
        localStorage.setItem("pos_menu_v3_remote_synced", "1");
        if (migrated.changed) {
          dbWrite("products", normalized);
        }
      }
      if (normalized.length > 0) {
        setProducts(normalized);
        setCart((prev) => validateCartAgainstProducts(prev, normalized));
        localStorage.setItem(STORAGE_KEYS.stock, JSON.stringify(normalized));
      }
    }

    if (typeof remotePin === "string" && remotePin.trim().length >= 4) {
      anySuccess = true;
      const cleanPin = remotePin.trim();
      setAdminPin(cleanPin);
      localStorage.setItem(STORAGE_KEYS.adminPin, cleanPin);
    }

    if (Array.isArray(remoteOrders)) {
      anySuccess = true;
      setSales((prev) => {
        const merged = mergeOrdersByInvoice(prev, remoteOrders);
        localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(merged));
        return merged;
      });
    }

    if (Array.isArray(remoteArchive)) {
      anySuccess = true;
      setArchiveSales((prev) => {
        const merged = mergeOrdersByInvoice(prev, remoteArchive);
        localStorage.setItem(STORAGE_KEYS.archiveSales, JSON.stringify(merged));
        return merged;
      });
    }

    if (Array.isArray(remoteDue)) {
      anySuccess = true;
      const normalizedDue = remoteDue.filter(Boolean).map(enrichOrderRecord);
      setDueOrders(normalizedDue);
      localStorage.setItem(STORAGE_KEYS.dueOrders, JSON.stringify(normalizedDue));
    }

    if (typeof remoteSeq === "number" && remoteSeq >= 1001) {
      anySuccess = true;
      setInvoiceSeq((prev) => {
        const next = Math.max(prev, remoteSeq);
        localStorage.setItem(STORAGE_KEYS.invoiceSeq, String(next));
        return next;
      });
    }

    if (remoteKitchen !== null) {
      anySuccess = true;
      applySyncedKitchenOrders(remoteKitchen);
    }

    if (anySuccess) {
      setSyncStatus("live");
    } else if (!navigator.onLine) {
      setSyncStatus("offline");
    }
  }, [applySyncedKitchenOrders]);

  useEffect(() => {
    hydrateFromFirebase();

    const handleFocus = () => {
      if (navigator.onLine) {
        hydrateFromFirebase();
      }
    };
    const handleOnline = () => hydrateFromFirebase();
    const handleOffline = () => setSyncStatus("offline");
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.kitchenOrders && e.newValue) {
        const parsed = safeJsonParse<unknown>(e.newValue, []);
        applySyncedKitchenOrders(parsed);
      }
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("storage", handleStorage);
    };
  }, [applySyncedKitchenOrders, hydrateFromFirebase]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (navigator.onLine) {
        syncKitchenOnly();
      }
    }, 6000);
    return () => clearInterval(timer);
  }, [syncKitchenOnly]);

  const cartSubtotal = useMemo(() => {
    return Object.entries(cart).reduce((sum, [idStr, qty]) => {
      if (!qty || qty <= 0) return sum;
      const prod = products.find((p) => p.id === Number(idStr));
      return sum + (prod ? prod.price * qty : 0);
    }, 0);
  }, [cart, products]);

  const discountDetails = useMemo(
    () =>
      computeDiscountDetails(
        cartSubtotal,
        discountType,
        Math.max(0, Number(discountRawValue) || 0)
      ),
    [cartSubtotal, discountType, discountRawValue]
  );

  const handleAddToCart = (productId: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const currentQty = cart[productId] || 0;
    if (currentQty + 1 > prod.stock) {
      showToast("পর্যাপ্ত স্টক নেই!", "error");
      return;
    }
    setCart((prev) => ({ ...prev, [productId]: currentQty + 1 }));
  };

  const handleChangeQty = (productId: number, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const nextQty = (cart[productId] || 0) + delta;
    if (nextQty <= 0) {
      setCart((prev) => {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
      return;
    }
    if (nextQty > prod.stock) {
      showToast("পর্যাপ্ত স্টক নেই!", "error");
      return;
    }
    setCart((prev) => ({ ...prev, [productId]: nextQty }));
  };

  const handleClearCart = () => {
    setCart({});
    setDiscountRawValue("");
  };

  const handleOpenAddProduct = async () => {
    if (!(await verifyPin("নতুন পণ্য যোগ"))) return;
    setAddProductOpen(true);
  };

  const handleSaveNewProduct = (prod: {
    name: string;
    price: number;
    stock: number;
    image: string;
  }) => {
    const nextId =
      products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
    const nextProducts: Product[] = [
      ...products,
      {
        id: nextId,
        name: prod.name,
        price: prod.price,
        stock: prod.stock,
        image: prod.image
      }
    ];
    persistProducts(nextProducts);
    setAddProductOpen(false);
    showToast(`"${prod.name}" সফলভাবে যোগ করা হয়েছে!`, "success");
  };

  const handleOpenStock = async () => {
    if (!(await verifyPin("স্টক ম্যানেজমেন্টে প্রবেশ"))) return;
    setStockModalOpen(true);
  };

  const handleOpenPrice = async () => {
    if (!(await verifyPin("মূল্য নির্ধারণে প্রবেশ"))) return;
    setPriceModalOpen(true);
  };

  const handleDeleteProduct = async (product: Product): Promise<boolean> => {
    if (!(await verifyPin(`"${product.name}" পণ্য ডিলিট`))) return false;
    const confirmed = await openConfirm({
      title: "পণ্য মুছে ফেলুন",
      message: `আপনি কি "${product.name}" পণ্যটি তালিকা থেকে স্থায়ীভাবে মুছে ফেলতে চান?`,
      confirmLabel: "হ্যাঁ, মুছুন",
      danger: true
    });
    if (!confirmed) return false;

    const nextProducts = products.filter((p) => p.id !== product.id);
    persistProducts(nextProducts);
    showToast(`"${product.name}" মুছে ফেলা হয়েছে।`, "info");
    return true;
  };

  const handleOpenCheckout = () => {
    const hasItems = Object.values(cart).some((q) => q > 0);
    if (!hasItems) {
      showToast("আগে অন্তত একটি পণ্য নির্বাচন করুন।", "error");
      return;
    }
    setCheckoutOpen(true);
  };

  const handleConfirmOrder = async (params: {
    isDue: boolean;
    customerName: string;
    paidAmount: number;
    discountType: DiscountType;
    discountRaw: number;
    kitchenNote: string;
  }) => {
    const entries = Object.entries(cart).filter(([, q]) => q > 0);
    if (entries.length === 0) return;

    setCheckoutSubmitting(true);
    try {
      const assignedInvoice = await reserveNextInvoiceNumber(invoiceSeq);

      let subtotal = 0;
      const items: OrderItem[] = [];
      const updatedProducts = products.map((prod) => {
        const qty = cart[prod.id] || 0;
        if (qty <= 0) return prod;
        const lineSub = prod.price * qty;
        subtotal += lineSub;
        items.push({
          id: prod.id,
          name: prod.name,
          price: prod.price,
          qty,
          subtotal: lineSub
        });
        return {
          ...prod,
          stock: Math.max(0, prod.stock - qty)
        };
      });

      const disc = computeDiscountDetails(
        subtotal,
        params.discountType,
        params.discountRaw
      );
      const total = disc.netTotal;
      const safePaid = params.isDue
        ? Math.max(0, Math.min(total, Math.round(params.paidAmount)))
        : total;
      const dueAmount = params.isDue ? Math.max(0, total - safePaid) : 0;

      const nowIso = new Date().toISOString();
      const ym = getCurrentYearMonth(nowIso);
      const displayDate = new Date().toLocaleString("bn-BD");
      const customerLabel = params.customerName || "নগদ কাস্টমার";
      const deliveryLabel = params.isDue ? "Due Delivery" : "Cash Delivery";

      const orderRecord: OrderRecord = {
        invoice: assignedInvoice,
        date: displayDate,
        createdAt: nowIso,
        year: ym.year,
        month: ym.month,
        yearMonth: ym.yearMonth,
        customer: customerLabel,
        deliveryType: deliveryLabel,
        subtotal,
        discount: disc.discountAmount,
        total,
        paid: safePaid,
        due: dueAmount,
        items
      };

      const kitchenTicket: KitchenOrder = {
        invoice: assignedInvoice,
        date: displayDate,
        createdAt: nowIso,
        updatedAt: nowIso,
        customer: customerLabel,
        deliveryType: deliveryLabel,
        note: params.kitchenNote,
        status: "pending",
        items
      };

      const nextSales = [...sales, orderRecord];
      const nextArchive = [
        ...archiveSales.filter((a) => a.invoice !== orderRecord.invoice),
        orderRecord
      ];

      const optimisticKitchen = [
        ...kitchenOrders.filter((k) => k.invoice !== kitchenTicket.invoice),
        kitchenTicket
      ].sort((a, b) => a.invoice - b.invoice);

      setKitchenOrders(optimisticKitchen);
      localStorage.setItem(
        STORAGE_KEYS.kitchenOrders,
        JSON.stringify(optimisticKitchen)
      );

      pushKitchenOrderToCloud(kitchenOrders, kitchenTicket).then(
        ({ orders: syncedKitchen, synced }) => {
          setKitchenOrders(syncedKitchen);
          localStorage.setItem(
            STORAGE_KEYS.kitchenOrders,
            JSON.stringify(syncedKitchen)
          );
          if (synced) setSyncStatus("live");
        }
      );

      persistProducts(updatedProducts);
      persistSalesAndArchive(nextSales, nextArchive);

      if (params.isDue && dueAmount > 0) {
        persistDueOrders([...dueOrders, orderRecord]);
      }

      persistInvoiceSeq(assignedInvoice + 1);
      setCart({});
      setDiscountRawValue("");
      setCheckoutOpen(false);
      setLastReceiptOrder(orderRecord);
      setReceiptOpen(true);
      showToast(
        `মেমো #${assignedInvoice} বিল তৈরি হয়েছে ও কিচেনে পাঠানো হয়েছে!`,
        "success"
      );
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  const handleCopyAppLink = async (path: string, label: string) => {
    try {
      const fullUrl = new URL(path, window.location.origin).toString();
      await navigator.clipboard.writeText(fullUrl);
      showToast(`${label} লিংক কপি হয়েছে!`, "success");
    } catch {
      showToast(`লিংক কপি করা যায়নি, ${path} ব্যবহার করুন।`, "error");
    }
  };

  const handleSettleDue = (index: number) => {
    const target = dueOrders[index];
    if (!target) return;

    const nextSales = sales.map((s) =>
      s.invoice === target.invoice
        ? {
            ...s,
            paid: Number(s.total) || 0,
            due: 0,
            deliveryType: "Cash Delivery" as const,
            dueSettled: true
          }
        : s
    );

    const nextArchive = archiveSales.map((a) =>
      a.invoice === target.invoice
        ? {
            ...a,
            paid: Number(a.total) || 0,
            due: 0,
            deliveryType: "Cash Delivery" as const,
            dueSettled: true
          }
        : a
    );

    const nextDue = dueOrders.filter((_, idx) => idx !== index);
    persistDueOrders(nextDue);
    persistSalesAndArchive(nextSales, nextArchive);
    showToast(`#${target.invoice} বাকি পরিশোধ সম্পন্ন!`, "success");
  };

  const handleChangeAdminPin = async () => {
    if (!(await verifyPin("বর্তমান পিন দিয়ে নতুন পিন সেট"))) return;

    const firstNew = await openPinPrompt({
      title: "🔑 নতুন পিন সেট",
      desc: "নতুন পিন লিখুন (কমপক্ষে ৪ অক্ষর):",
      placeholder: "নতুন পিন",
      validator: (val) =>
        val.length >= 4
          ? { ok: true }
          : { ok: false, message: "কমপক্ষে ৪ অক্ষরের পিন দিন।" }
    });
    if (!firstNew) return;

    const secondNew = await openPinPrompt({
      title: "🔑 পিন নিশ্চিত করুন",
      desc: "নতুন পিন আবার লিখুন:",
      placeholder: "আবার লিখুন",
      validator: (val) =>
        val === firstNew
          ? { ok: true }
          : { ok: false, message: "দুইবার লেখা পিন মেলেনি!" }
    });
    if (!secondNew) return;

    setAdminPin(secondNew);
    localStorage.setItem(STORAGE_KEYS.adminPin, secondNew);
    dbWrite("adminPin", secondNew);
    showToast("নতুন পিন সফলভাবে সংরক্ষণ করা হয়েছে!", "success");
  };

  const handleClearReports = async () => {
    if (!(await verifyPin("সব রিপোর্ট রিসেট"))) return;

    const confirmed = await openConfirm({
      title: "বর্তমান রিপোর্ট রিসেট",
      message:
        "আপনি কি বর্তমান রিপোর্ট, বাকি হিসাব ও স্টক রিসেট করতে চান? ('চলমান হিসাব' মুছবে না)",
      confirmLabel: "হ্যাঁ, রিসেট করুন",
      danger: true
    });
    if (!confirmed) return;

    const savedImages: Record<number, string> = {};
    products.forEach((p) => {
      const clean = sanitizeImageUrl(p.image);
      if (clean) savedImages[p.id] = clean;
    });

    localStorage.removeItem(STORAGE_KEYS.sales);
    localStorage.removeItem(STORAGE_KEYS.dueOrders);
    localStorage.removeItem(STORAGE_KEYS.stock);
    localStorage.removeItem(STORAGE_KEYS.invoiceSeq);

    const resetProducts = DEFAULT_PRODUCTS.map((p) => ({
      ...p,
      name: normalizeName(p.name),
      image: savedImages[p.id] || sanitizeImageUrl(DEFAULT_IMAGES[p.id]) || ""
    }));

    setCart({});
    persistProducts(resetProducts);
    setSales([]);
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify([]));
    dbWrite("orders", []);
    persistDueOrders([]);
    persistInvoiceSeq(1001);
    showToast("বর্তমান রিপোর্ট ও স্টক রিসেট করা হয়েছে।", "success");
  };

  const handleResetArchiveSales = async () => {
    if (archiveSales.length === 0) {
      showToast("চলমান হিসাবে কোনো সংরক্ষিত ডেটা নেই।", "info");
      return;
    }
    if (!(await verifyPin("'চলমান হিসাব' রিসেট"))) return;

    const firstConfirm = await openConfirm({
      title: "চলমান হিসাব রিসেট",
      message:
        "আপনি কি পুরো মাস ও বছরের 'চলমান হিসাব' স্থায়ীভাবে মুছে ফেলতে চান?",
      confirmLabel: "এগিয়ে যান",
      danger: true
    });
    if (!firstConfirm) return;

    const secondConfirm = await openConfirm({
      title: "চূড়ান্ত সতর্কতা",
      message:
        "এটি মুছে গেলে আগের মাস/বছরের হিসাব আর ফেরত পাওয়া যাবে না। নিশ্চিতভাবে রিসেট করবেন?",
      confirmLabel: "হ্যাঁ, স্থায়ীভাবে মুছুন",
      danger: true
    });
    if (!secondConfirm) return;

    setArchiveSales([]);
    localStorage.removeItem(STORAGE_KEYS.archiveSales);
    dbWrite("archiveSales", []);
    showToast("চলমান হিসাব স্থায়ীভাবে রিসেট করা হয়েছে।", "success");
  };

  const handleUpdateQr = (provider: PaymentProvider, dataUrl: string) => {
    const nextQr: PaymentQr = { ...paymentQr, [provider]: dataUrl };
    persistPaymentQr(nextQr);
    showToast("QR কোডের ছবি সফলভাবে সংরক্ষণ করা হয়েছে!", "success");
  };

  const handleRemoveQr = async (provider: PaymentProvider) => {
    if (!paymentQr[provider]) {
      showToast("মুছে ফেলার মতো কোনো QR ছবি সেট করা নেই।", "info");
      return;
    }
    if (!(await verifyPin("QR কোডের ছবি মুছে ফেলতে"))) return;
    const nextQr: PaymentQr = { ...paymentQr, [provider]: "" };
    persistPaymentQr(nextQr);
    showToast("QR কোডের ছবি মুছে ফেলা হয়েছে।", "info");
  };

  const activeKitchenCount = useMemo(
    () => kitchenOrders.filter((o) => o.status !== "served").length,
    [kitchenOrders]
  );

  return (
    <>
      <div className="no-print">
        <PosHeader
          syncStatus={syncStatus}
          dueCount={dueOrders.length}
          activeKitchenCount={activeKitchenCount}
          onOpenAddProduct={handleOpenAddProduct}
          onOpenStock={handleOpenStock}
          onOpenPrice={handleOpenPrice}
          onOpenDue={() => setDueModalOpen(true)}
          onOpenReport={() => setReportModalOpen(true)}
          onOpenPayment={() => setPaymentModalOpen(true)}
          onOpenSeparateApps={() => setSeparateAppsOpen(true)}
        />

        <main className="mx-auto my-4 max-w-[1100px] px-3.5">
          <div className="mb-3 inline-block rounded-full border border-[#f9a8d4] bg-gradient-to-r from-[#fce7f3] to-[#fef3c7] px-3.5 py-1.5 text-[1.08rem] font-bold text-[#831843]">
            মেনু ও পণ্যের তালিকা
          </div>

          <ProductGrid
            products={products}
            cart={cart}
            onAddToCart={handleAddToCart}
          />

          <OrderPanel
            products={products}
            cart={cart}
            discountType={discountType}
            discountRawValue={discountRawValue}
            discountDetails={discountDetails}
            deliveryType={deliveryType}
            onChangeQty={handleChangeQty}
            onClearCart={handleClearCart}
            onDiscountTypeChange={setDiscountType}
            onDiscountValueChange={setDiscountRawValue}
            onDeliveryTypeChange={setDeliveryType}
            onOpenCheckout={handleOpenCheckout}
          />
        </main>
      </div>

      <div className="print-only-area">
        {lastReceiptOrder && <ReceiptSheet order={lastReceiptOrder} forPrint />}
      </div>

      <AddProductModal
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        onSave={handleSaveNewProduct}
        onError={(msg) => showToast(msg, "error")}
      />

      <StockModal
        open={stockModalOpen}
        products={products}
        onClose={() => setStockModalOpen(false)}
        onSaveAll={(updated) => {
          persistProducts(updated);
          setStockModalOpen(false);
          showToast("স্টক ও ছবি আপডেট করা হয়েছে!", "success");
        }}
        onDeleteProduct={handleDeleteProduct}
      />

      <PriceModal
        open={priceModalOpen}
        products={products}
        onClose={() => setPriceModalOpen(false)}
        onSaveAll={(updated) => {
          persistProducts(updated);
          setPriceModalOpen(false);
          showToast("মূল্য তালিকা আপডেট করা হয়েছে!", "success");
        }}
        onDeleteProduct={handleDeleteProduct}
      />

      <CheckoutModal
        open={checkoutOpen}
        products={products}
        cart={cart}
        initialDiscountType={discountType}
        initialDiscountRaw={discountRawValue}
        deliveryType={deliveryType}
        submitting={checkoutSubmitting}
        onClose={() => setCheckoutOpen(false)}
        onConfirm={handleConfirmOrder}
      />

      <ReceiptModal
        open={receiptOpen}
        order={lastReceiptOrder}
        onClose={() => setReceiptOpen(false)}
        onPrint={() => window.print()}
      />

      <DueModal
        open={dueModalOpen}
        dueOrders={dueOrders}
        onClose={() => setDueModalOpen(false)}
        onSettleDue={handleSettleDue}
      />

      <ReportModal
        open={reportModalOpen}
        sales={sales}
        archiveSales={archiveSales}
        onClose={() => setReportModalOpen(false)}
        onChangeAdminPin={handleChangeAdminPin}
        onClearReports={handleClearReports}
        onResetArchiveSales={handleResetArchiveSales}
      />

      <PaymentModal
        open={paymentModalOpen}
        paymentQr={paymentQr}
        cartTotal={discountDetails.netTotal}
        onClose={() => setPaymentModalOpen(false)}
        onUpdateQr={handleUpdateQr}
        onRemoveQr={handleRemoveQr}
        onError={(msg) => showToast(msg, "error")}
      />

      <SeparateAppsModal
        open={separateAppsOpen}
        activeKitchenCount={activeKitchenCount}
        onClose={() => setSeparateAppsOpen(false)}
        onCopyLink={handleCopyAppLink}
      />

      <PinModal
        open={Boolean(pinRequest)}
        title={pinRequest?.title || ""}
        desc={pinRequest?.desc || ""}
        placeholder={pinRequest?.placeholder || "****"}
        validator={pinRequest?.validator || (() => ({ ok: true }))}
        onCancel={() => {
          const resolver = pinRequest?.resolve;
          setPinRequest(null);
          resolver?.(null);
        }}
        onSubmit={(val) => {
          const resolver = pinRequest?.resolve;
          setPinRequest(null);
          resolver?.(val);
        }}
      />

      <ConfirmModal
        open={Boolean(confirmRequest)}
        options={confirmRequest?.options || null}
        onCancel={() => {
          const resolver = confirmRequest?.resolve;
          setConfirmRequest(null);
          resolver?.(false);
        }}
        onConfirm={() => {
          const resolver = confirmRequest?.resolve;
          setConfirmRequest(null);
          resolver?.(true);
        }}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
