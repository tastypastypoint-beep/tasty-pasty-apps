import React from "react";
import { DeliveryType, DiscountDetails, DiscountType, Product } from "../types/pos";

interface OrderPanelProps {
  products: Product[];
  cart: Record<number, number>;
  discountType: DiscountType;
  discountRawValue: string;
  discountDetails: DiscountDetails;
  deliveryType: DeliveryType;
  onChangeQty: (productId: number, delta: number) => void;
  onClearCart: () => void;
  onDiscountTypeChange: (type: DiscountType) => void;
  onDiscountValueChange: (val: string) => void;
  onDeliveryTypeChange: (type: DeliveryType) => void;
  onOpenCheckout: () => void;
}

export const OrderPanel: React.FC<OrderPanelProps> = ({
  products,
  cart,
  discountType,
  discountRawValue,
  discountDetails,
  deliveryType,
  onChangeQty,
  onClearCart,
  onDiscountTypeChange,
  onDiscountValueChange,
  onDeliveryTypeChange,
  onOpenCheckout
}) => {
  const entries = Object.entries(cart)
    .map(([idStr, qty]) => {
      const prod = products.find((p) => p.id === Number(idStr));
      return prod && qty > 0 ? { prod, qty } : null;
    })
    .filter((entry): entry is { prod: Product; qty: number } => entry !== null);

  return (
    <section
      id="currentOrderSection"
      className="mt-5 overflow-hidden rounded-2xl border-[1.5px] border-[#f9a8d4] bg-gradient-to-b from-[#fff8fb] to-white shadow-[0_4px_14px_rgba(216,27,96,0.08)]"
    >
      <div className="flex items-center justify-between border-b border-[#fbcfe8] bg-gradient-to-r from-[#fce7f3] to-[#fef3c7] px-4 py-3.5 text-[1.05rem] font-bold text-[#831843]">
        <span>বর্তমান অর্ডার</span>
        <button
          type="button"
          onClick={onClearCart}
          className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1 text-xs font-bold text-[#1f2937] hover:bg-gray-50"
        >
          মুছুন
        </button>
      </div>

      <div className="min-h-[170px] border-b border-[#e5e7eb] bg-white/70 px-4 py-3.5">
        {entries.length === 0 ? (
          <div className="flex min-h-[140px] items-center justify-center text-[0.92rem] text-[#9ca3af]">
            কোনো পণ্য যোগ করা হয়নি
          </div>
        ) : (
          entries.map(({ prod, qty }) => (
            <div
              key={prod.id}
              className="flex items-center justify-between gap-2 border-b border-dashed border-[#e5e7eb] py-2 text-[0.9rem] last:border-b-0"
            >
              <div>
                <strong>{prod.name}</strong>
                <div className="text-[0.78rem] text-[#6b7280]">
                  ৳ {prod.price} × {qty} = ৳ {prod.price * qty}
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeQty(prod.id, -1)}
                  className="h-6 w-6 cursor-pointer rounded-md border border-[#e5e7eb] bg-[#f9fafb] font-bold hover:bg-gray-100"
                >
                  -
                </button>
                <span className="min-w-[18px] text-center font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => onChangeQty(prod.id, 1)}
                  className="h-6 w-6 cursor-pointer rounded-md border border-[#e5e7eb] bg-[#f9fafb] font-bold hover:bg-gray-100"
                >
                  +
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-gradient-to-b from-[#fffdfd] to-[#fdf2f8] px-4 py-3.5">
        <div className="mb-3 rounded-xl border border-[#fbcfe8] bg-white px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.88rem] font-bold">🏷️ ডিসকাউন্ট (ছাড়):</span>
            <div className="inline-flex items-center gap-1.5">
              <select
                value={discountType}
                onChange={(e) =>
                  onDiscountTypeChange(
                    e.target.value === "percent" ? "percent" : "amount"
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
                value={discountRawValue}
                onChange={(e) => onDiscountValueChange(e.target.value)}
                className="w-[84px] rounded-lg border border-[#cbd5e1] px-2 py-1.5 text-right text-[0.88rem] font-bold text-[#ad1457]"
              />
            </div>
          </div>
        </div>

        <div className="mb-1.5 flex items-center justify-between text-[0.88rem] font-semibold text-[#6b7280]">
          <span>সাব-টোটাল:</span>
          <span>৳ {discountDetails.subtotal}</span>
        </div>

        {discountDetails.discountAmount > 0 && (
          <div className="mb-2 flex items-center justify-between text-[0.88rem] font-bold text-[#059669]">
            <span>{discountDetails.label}</span>
            <span>- ৳ {discountDetails.discountAmount}</span>
          </div>
        )}

        <div className="mb-2 text-[0.85rem] font-semibold text-[#6b7280]">
          ডেলিভারির ধরন:
        </div>
        <div className="mb-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onDeliveryTypeChange("cash")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-[#d81b60] px-3 py-2.5 text-[0.88rem] font-bold transition ${
              deliveryType === "cash"
                ? "border-[#ad1457] bg-gradient-to-br from-[#d81b60] to-[#ad1457] text-white"
                : "bg-white text-[#ad1457]"
            }`}
          >
            💵 Cash Delivery
          </button>
          <button
            type="button"
            onClick={() => onDeliveryTypeChange("due")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-[#d81b60] px-3 py-2.5 text-[0.88rem] font-bold transition ${
              deliveryType === "due"
                ? "border-[#ad1457] bg-gradient-to-br from-[#d81b60] to-[#ad1457] text-white"
                : "bg-white text-[#ad1457]"
            }`}
          >
            📝 Due Delivery
          </button>
        </div>

        <div className="mb-3 flex items-center justify-between text-[1.05rem] font-bold">
          <span>মোট টাকা:</span>
          <span className="text-[1.15rem] text-[#ad1457]">
            ৳ {discountDetails.netTotal}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCheckout}
          className="w-full cursor-pointer rounded-[10px] bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-4 py-3 text-[0.95rem] font-bold text-white shadow-[0_4px_12px_rgba(216,27,96,0.25)] active:scale-[0.99]"
        >
          অর্ডার কনফার্ম ও বিল প্রিন্ট করুন
        </button>
      </div>
    </section>
  );
};
