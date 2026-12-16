import React, { useEffect, useState } from "react";
import {
  DeliveryType,
  DiscountType,
  OrderRecord,
  Product
} from "../types/pos";
import { computeDiscountDetails } from "../utils/posHelpers";
import { ModalFrame } from "./ProductModals";

interface CheckoutModalProps {
  open: boolean;
  products: Product[];
  cart: Record<number, number>;
  initialDiscountType: DiscountType;
  initialDiscountRaw: string;
  deliveryType: DeliveryType;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (params: {
    isDue: boolean;
    customerName: string;
    paidAmount: number;
    discountType: DiscountType;
    discountRaw: number;
    kitchenNote: string;
  }) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  products,
  cart,
  initialDiscountType,
  initialDiscountRaw,
  deliveryType,
  submitting,
  onClose,
  onConfirm
}) => {
  const [discountType, setDiscountType] = useState<DiscountType>("amount");
  const [discountRaw, setDiscountRaw] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [kitchenNote, setKitchenNote] = useState("");
  const [paidInput, setPaidInput] = useState<string>("0");
  const [paidManuallyEdited, setPaidManuallyEdited] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const entries = Object.entries(cart)
    .map(([idStr, qty]) => {
      const prod = products.find((p) => p.id === Number(idStr));
      return prod && qty > 0 ? { prod, qty } : null;
    })
    .filter((entry): entry is { prod: Product; qty: number } => entry !== null);

  const subtotal = entries.reduce(
    (sum, { prod, qty }) => sum + prod.price * qty,
    0
  );

  const disc = computeDiscountDetails(
    subtotal,
    discountType,
    Math.max(0, Number(discountRaw) || 0)
  );

  useEffect(() => {
    if (open) {
      setDiscountType(initialDiscountType);
      setDiscountRaw(Number(initialDiscountRaw) > 0 ? initialDiscountRaw : "");
      setCustomerName("");
      setKitchenNote("");
      const initDisc = computeDiscountDetails(
        subtotal,
        initialDiscountType,
        Math.max(0, Number(initialDiscountRaw) || 0)
      );
      setPaidInput(deliveryType === "due" ? "0" : String(initDisc.netTotal));
      setPaidManuallyEdited(false);
      setErrorMsg("");
    }
  }, [open, initialDiscountType, initialDiscountRaw, deliveryType, subtotal]);

  const handleDiscountChange = (nextType: DiscountType, nextRaw: string) => {
    setDiscountType(nextType);
    setDiscountRaw(nextRaw);
    setErrorMsg("");
    const nextDisc = computeDiscountDetails(
      subtotal,
      nextType,
      Math.max(0, Number(nextRaw) || 0)
    );
    if (!paidManuallyEdited && deliveryType !== "due") {
      setPaidInput(String(nextDisc.netTotal));
    }
  };

  const rawPaid = Number(paidInput);
  const clampedPaid = Number.isNaN(rawPaid)
    ? 0
    : Math.max(0, Math.min(disc.netTotal, Math.round(rawPaid)));
  const remainingDue = Math.max(0, disc.netTotal - clampedPaid);

  const handleSubmit = (isDue: boolean) => {
    if (submitting) return;
    setErrorMsg("");

    if (isDue) {
      if (!customerName.trim()) {
        setErrorMsg("বাকি রাখার জন্য কাস্টমারের নাম লিখুন।");
        return;
      }
      if (clampedPaid >= disc.netTotal && disc.netTotal > 0) {
        setErrorMsg(
          "বাকি রাখতে চাইলে জমা টাকা মোট বিলের চেয়ে কম হতে হবে (যেমন 0 বা আংশিক টাকা)।"
        );
        return;
      }
    }

    onConfirm({
      isDue,
      customerName: customerName.trim(),
      paidAmount: isDue ? clampedPaid : disc.netTotal,
      discountType,
      discountRaw: Math.max(0, Number(discountRaw) || 0),
      kitchenNote: kitchenNote.trim()
    });
  };

  return (
    <ModalFrame
      open={open}
      title="🧾 অর্ডার কনফার্ম ও বিল"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit(true)}
            className="cursor-pointer rounded-lg border border-yellow-300/60 bg-gradient-to-b from-[#742712] to-[#3e1107] px-3.5 py-2 text-xs font-bold text-[#fff3c4] disabled:opacity-50"
          >
            {submitting ? "সংরক্ষণ হচ্ছে..." : "Due Delivery"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit(false)}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {submitting ? "সংরক্ষণ হচ্ছে..." : "Cash Delivery"}
          </button>
        </>
      }
    >
      <div className="mb-3">
        {entries.map(({ prod, qty }) => (
          <div
            key={prod.id}
            className="mb-2 flex items-center justify-between gap-2.5 rounded-[10px] border border-[#e5e7eb] px-3 py-2 text-[0.88rem]"
          >
            <span>
              {prod.name} × {qty}
            </span>
            <strong>৳ {prod.price * qty}</strong>
          </div>
        ))}

        <div className="flex items-center justify-between px-1 pt-1.5 text-[0.88rem] font-semibold text-[#6b7280]">
          <span>সাব-টোটাল:</span>
          <span>৳ {disc.subtotal}</span>
        </div>

        {disc.discountAmount > 0 && (
          <div className="flex items-center justify-between px-1 text-[0.88rem] font-bold text-[#059669]">
            <span>{disc.label}</span>
            <span>- ৳ {disc.discountAmount}</span>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between rounded-xl border border-[#fbcfe8] bg-[#fdf2f8] p-3 font-bold">
          <span>
            ধরন: {deliveryType === "due" ? "Due Delivery (বাকি)" : "Cash Delivery (নগদ)"}
          </span>
          <span>মোট: ৳ {disc.netTotal}</span>
        </div>
      </div>

      <div className="mb-3 rounded-xl border border-[#fbcfe8] bg-white px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.88rem] font-bold">🏷️ ডিসকাউন্ট (ছাড়):</span>
          <div className="inline-flex items-center gap-1.5">
            <select
              value={discountType}
              onChange={(e) =>
                handleDiscountChange(
                  e.target.value === "percent" ? "percent" : "amount",
                  discountRaw
                )
              }
              className="rounded-lg border border-[#cbd5e1] bg-[#fdf2f8] px-2 py-1.5 text-[0.82rem] font-bold text-[#ad1457]"
            >
              <option value="amount">টাকা (৳)</option>
              <option value="percent">শতাংশ (%)</option>
            </select>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={discountRaw}
              onChange={(e) => handleDiscountChange(discountType, e.target.value)}
              className="w-[84px] rounded-lg border border-[#cbd5e1] px-2 py-1.5 text-right text-[0.88rem] font-bold text-[#ad1457]"
            />
          </div>
        </div>
      </div>

      <label className="text-[0.78rem] text-[#6b7280]">
        কাস্টমারের নাম (বাকির ক্ষেত্রে আবশ্যক)
      </label>
      <input
        type="text"
        value={customerName}
        onChange={(e) => {
          setCustomerName(e.target.value);
          if (errorMsg) setErrorMsg("");
        }}
        placeholder="কাস্টমারের নাম লিখুন"
        className="mb-2.5 mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      <div className="flex items-center justify-between">
        <label className="text-[0.78rem] text-[#6b7280]">জমা টাকা (টাকায়)</label>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setPaidManuallyEdited(true);
              setPaidInput("0");
              setErrorMsg("");
            }}
            className="cursor-pointer font-semibold text-[#ad1457] underline"
          >
            ০ জমা
          </button>
          <span className="font-bold text-[#92400e]">
            সম্ভাব্য বাকি: ৳ {remainingDue}
          </span>
        </div>
      </div>
      <input
        type="number"
        min="0"
        max={disc.netTotal}
        value={paidInput}
        onChange={(e) => {
          setPaidManuallyEdited(true);
          setPaidInput(e.target.value);
          if (errorMsg) setErrorMsg("");
        }}
        placeholder="জমা টাকা লিখুন"
        className="mb-2.5 mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      <label className="text-[0.78rem] text-[#6b7280]">
        কিচেন নোট (ঐচ্ছিক)
      </label>
      <input
        type="text"
        value={kitchenNote}
        onChange={(e) => setKitchenNote(e.target.value)}
        placeholder="যেমন: ঝাল কম / পার্সেল / চিনি কম"
        className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      {errorMsg && (
        <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700">
          {errorMsg}
        </div>
      )}
    </ModalFrame>
  );
};

export const ReceiptSheet: React.FC<{ order: OrderRecord; forPrint?: boolean }> = ({
  order,
  forPrint
}) => {
  const subVal = Number(order.subtotal ?? order.total) || 0;
  const discVal = Number(order.discount) || 0;

  return (
    <div
      className={`rounded-[10px] border border-dashed border-[#9ca3af] bg-white p-3.5 text-[0.88rem] text-[#111827] ${
        forPrint ? "receipt-sheet-print" : ""
      }`}
    >
      <div className="mb-2.5 border-b border-dashed border-[#9ca3af] pb-2.5 text-center">
        <img
          src="./assets/aistudio/file_00000000fc048211afde5c12d87f0682_f4b0e456.png"
          alt="Tasty & Pasty Point Logo"
          className="mx-auto mb-1.5 block h-auto w-[130px] max-w-full object-contain"
        />
        <div className="text-[1.15rem] font-bold">Tasty &amp; Pasty Point</div>
        <div className="mt-0.5 text-[0.78rem] text-[#4b5563]">
          SR Office Puthia, Rajshahi
        </div>
        <div className="mt-0.5 text-[0.78rem] text-[#4b5563]">
          ফোন: ০১৩১৬০৮০৯৬০
        </div>
        <div className="mt-0.5 text-[0.78rem] text-[#4b5563]">
          মেমো নং: #{order.invoice} | {order.date}
        </div>
      </div>

      <div className="flex justify-between py-1 text-[0.9rem]">
        <span>
          কাস্টমার: <strong>{order.customer}</strong>
        </span>
        <span>
          <strong>{order.deliveryType}</strong>
        </span>
      </div>

      <table className="my-2.5 w-full border-collapse">
        <thead>
          <tr>
            <th className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-left">
              আইটেম
            </th>
            <th className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-left">
              পরিমাণ
            </th>
            <th className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-right">
              টাকা
            </th>
          </tr>
        </thead>
        <tbody>
          {(order.items || []).map((item, idx) => (
            <tr key={`${item.id}-${idx}`}>
              <td className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-left">
                {item.name}
              </td>
              <td className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-left">
                {item.qty} × ৳{item.price}
              </td>
              <td className="border-b border-dotted border-[#d1d5db] px-1 py-1.5 text-right">
                ৳ {item.subtotal}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between py-1 text-[0.9rem]">
        <span>সাব-টোটাল</span>
        <span>৳ {subVal}</span>
      </div>

      {discVal > 0 && (
        <div className="flex justify-between py-1 text-[0.9rem] font-semibold text-[#059669]">
          <span>ডিসকাউন্ট</span>
          <span>- ৳ {discVal}</span>
        </div>
      )}

      <div className="mt-1.5 flex justify-between border-t border-dashed border-[#9ca3af] pt-2 text-base font-bold">
        <span>মোট বিল</span>
        <span>৳ {order.total}</span>
      </div>

      <div className="flex justify-between py-1 text-[0.9rem]">
        <span>জমা</span>
        <span>৳ {order.paid}</span>
      </div>
      <div className="flex justify-between py-1 text-[0.9rem]">
        <span>বাকি</span>
        <span>৳ {order.due}</span>
      </div>

      <div className="mt-2.5 text-center text-[0.78rem] text-[#4b5563]">
        ধন্যবাদ! আবার আসবেন।
      </div>
    </div>
  );
};

interface ReceiptModalProps {
  open: boolean;
  order: OrderRecord | null;
  onClose: () => void;
  onPrint: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open,
  order,
  onClose,
  onPrint
}) => {
  return (
    <ModalFrame
      open={open && Boolean(order)}
      title="🧾 ক্যাশ মেমো / বিল রসিদ"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onPrint}
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            🖨️ প্রিন্ট / PDF সেভ করুন
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold text-[#1f2937]"
          >
            বন্ধ করুন
          </button>
        </>
      }
    >
      {order && <ReceiptSheet order={order} />}
    </ModalFrame>
  );
};
