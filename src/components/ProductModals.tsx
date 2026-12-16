import React, { useEffect, useState } from "react";
import { Product } from "../types/pos";
import { normalizeName, sanitizeImageUrl } from "../utils/posHelpers";

interface ModalFrameProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export const ModalFrame: React.FC<ModalFrameProps> = ({
  open,
  title,
  onClose,
  children,
  footer
}) => {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3.5">
      <div className="flex max-h-[88vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
        <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3.5">
          <div className="text-[1.05rem] font-bold">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 cursor-pointer rounded-full bg-[#f3f4f6] text-lg leading-none hover:bg-gray-200"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3.5">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#e5e7eb] px-4 py-3">
          {footer}
        </div>
      </div>
    </div>
  );
};

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (prod: { name: string; price: number; stock: number; image: string }) => void;
  onError: (msg: string) => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  open,
  onClose,
  onSave,
  onError
}) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [image, setImage] = useState("");

  useEffect(() => {
    if (open) {
      setName("");
      setPrice("");
      setStock("");
      setImage("");
    }
  }, [open]);

  const handleSubmit = () => {
    const cleanName = normalizeName(name.trim());
    const priceVal = Number(price);
    const stockVal = Number(stock);
    if (
      !cleanName ||
      price.trim() === "" ||
      Number.isNaN(priceVal) ||
      priceVal < 0 ||
      stock.trim() === "" ||
      Number.isNaN(stockVal) ||
      stockVal < 0
    ) {
      onError("দয়া করে পণ্যের সঠিক নাম, দাম ও পিস লিখুন।");
      return;
    }

    onSave({
      name: cleanName,
      price: priceVal,
      stock: Math.floor(stockVal),
      image: sanitizeImageUrl(image)
    });
  };

  return (
    <ModalFrame
      open={open}
      title="➕ নতুন পণ্য যোগ করুন"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold text-[#1f2937]"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            সংরক্ষণ করুন
          </button>
        </>
      }
    >
      <label className="text-[0.78rem] text-[#6b7280]">পণ্যের নাম *</label>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="যেমন: চিকেন প্যাটিস"
        className="mb-2.5 mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      <label className="text-[0.78rem] text-[#6b7280]">দাম (টাকায়) *</label>
      <input
        type="number"
        min="0"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        placeholder="যেমন: 40"
        className="mb-2.5 mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      <label className="text-[0.78rem] text-[#6b7280]">স্টক / পিস *</label>
      <input
        type="number"
        min="0"
        value={stock}
        onChange={(e) => setStock(e.target.value)}
        placeholder="যেমন: 50"
        className="mb-2.5 mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />

      <label className="text-[0.78rem] text-[#6b7280]">ছবির URL (ঐচ্ছিক)</label>
      <input
        type="text"
        value={image}
        onChange={(e) => setImage(e.target.value)}
        placeholder="https://i.ibb.co.com/.../image.jpg"
        className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-2 text-[0.85rem]"
      />
    </ModalFrame>
  );
};

interface StockModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSaveAll: (updatedProducts: Product[]) => void;
  onDeleteProduct: (product: Product) => Promise<boolean>;
}

export const StockModal: React.FC<StockModalProps> = ({
  open,
  products,
  onClose,
  onSaveAll,
  onDeleteProduct
}) => {
  const [drafts, setDrafts] = useState<Product[]>([]);

  useEffect(() => {
    if (open) {
      setDrafts(products.map((p) => ({ ...p })));
    }
  }, [open, products]);

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleDelete = async (item: Product) => {
    const deleted = await onDeleteProduct(item);
    if (deleted) {
      setDrafts((prev) => prev.filter((p) => p.id !== item.id));
    }
  };

  return (
    <ModalFrame
      open={open}
      title="📦 পণ্যের স্টক, সিরিয়াল ও ছবি"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold text-[#1f2937]"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={() =>
              onSaveAll(
                drafts.map((d) => ({
                  ...d,
                  stock: Math.max(0, Math.floor(Number(d.stock) || 0)),
                  image: sanitizeImageUrl(d.image)
                }))
              )
            }
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            সংরক্ষণ ও বন্ধ করুন
          </button>
        </>
      }
    >
      <p className="mb-2.5 text-[0.78rem] text-[#6b7280]">
        <strong>⬆️</strong> / <strong>⬇️</strong> বাটনে চেপে পণ্য উপরে-নিচে সাজান, স্টক ও ছবির লিংক দিন অথবা <strong>🗑️ মুছুন</strong> বাটনে চাপুন।
      </p>
      {drafts.length === 0 ? (
        <p className="text-[0.78rem] text-[#6b7280]">
          কোনো পণ্য নেই। &apos;➕ নতুন পণ্য&apos; থেকে পণ্য যোগ করুন।
        </p>
      ) : (
        drafts.map((p, index) => (
          <div
            key={p.id}
            className="mb-2.5 rounded-xl border border-[#e5e7eb] bg-[#fafafa] p-2.5"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.95rem] font-bold">
                <span className="mr-1.5 inline-block rounded-full bg-[#fce7f3] px-2 py-0.5 text-[0.74rem] font-bold text-[#ad1457]">
                  #{index + 1}
                </span>
                {p.name}
              </span>
              <div className="inline-flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                  title="উপরে তুলুন"
                  className="cursor-pointer rounded-[7px] border border-[#cbd5e1] bg-[#f1f5f9] px-2 py-1 text-xs font-bold text-[#1e293b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ⬆️
                </button>
                <button
                  type="button"
                  disabled={index === drafts.length - 1}
                  onClick={() => moveItem(index, 1)}
                  title="নিচে নামান"
                  className="cursor-pointer rounded-[7px] border border-[#cbd5e1] bg-[#f1f5f9] px-2 py-1 text-xs font-bold text-[#1e293b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ⬇️
                </button>
                <span className="text-[0.78rem] text-[#6b7280]">স্টক:</span>
                <input
                  type="number"
                  min="0"
                  value={p.stock}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setDrafts((prev) =>
                      prev.map((d) => (d.id === p.id ? { ...d, stock: val } : d))
                    );
                  }}
                  className="w-[74px] rounded-lg border border-[#cbd5e1] px-2 py-1 text-center font-bold text-[#ad1457]"
                />
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="cursor-pointer rounded-lg bg-gradient-to-b from-red-500 to-red-700 px-2 py-1 text-xs font-bold text-white"
                >
                  🗑️ মুছুন
                </button>
              </div>
            </div>
            <label className="text-[0.78rem] text-[#6b7280]">ছবির URL:</label>
            <input
              type="text"
              value={p.image}
              onChange={(e) => {
                const val = e.target.value;
                setDrafts((prev) =>
                  prev.map((d) => (d.id === p.id ? { ...d, image: val } : d))
                );
              }}
              placeholder="https://i.ibb.co.com/.../image.jpg"
              className="mt-1 w-full rounded-lg border border-[#cbd5e1] px-2.5 py-1.5 text-[0.85rem]"
            />
          </div>
        ))
      )}
    </ModalFrame>
  );
};

interface PriceModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSaveAll: (updatedProducts: Product[]) => void;
  onDeleteProduct: (product: Product) => Promise<boolean>;
}

export const PriceModal: React.FC<PriceModalProps> = ({
  open,
  products,
  onClose,
  onSaveAll,
  onDeleteProduct
}) => {
  const [drafts, setDrafts] = useState<Product[]>([]);

  useEffect(() => {
    if (open) {
      setDrafts(products.map((p) => ({ ...p })));
    }
  }, [open, products]);

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleDelete = async (item: Product) => {
    const deleted = await onDeleteProduct(item);
    if (deleted) {
      setDrafts((prev) => prev.filter((p) => p.id !== item.id));
    }
  };

  return (
    <ModalFrame
      open={open}
      title="💲 পণ্যের মূল্য ও সিরিয়াল নির্ধারণ"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold text-[#1f2937]"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={() =>
              onSaveAll(
                drafts.map((d) => ({
                  ...d,
                  price: Math.max(0, Number(d.price) || 0)
                }))
              )
            }
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            সংরক্ষণ ও বন্ধ করুন
          </button>
        </>
      }
    >
      <p className="mb-2.5 text-[0.78rem] text-[#6b7280]">
        <strong>⬆️</strong> / <strong>⬇️</strong> বাটনে চেপে সিরিয়াল বদলান, নতুন মূল্য লিখুন অথবা পণ্য মুছে ফেলুন:
      </p>
      {drafts.length === 0 ? (
        <p className="text-[0.78rem] text-[#6b7280]">
          কোনো পণ্য নেই। &apos;➕ নতুন পণ্য&apos; থেকে পণ্য যোগ করুন।
        </p>
      ) : (
        drafts.map((p, index) => (
          <div
            key={p.id}
            className="mb-2.5 rounded-xl border border-[#e5e7eb] bg-[#fafafa] p-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.95rem] font-bold">
                <span className="mr-1.5 inline-block rounded-full bg-[#fce7f3] px-2 py-0.5 text-[0.74rem] font-bold text-[#ad1457]">
                  #{index + 1}
                </span>
                {p.name}
              </span>
              <div className="inline-flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                  title="উপরে তুলুন"
                  className="cursor-pointer rounded-[7px] border border-[#cbd5e1] bg-[#f1f5f9] px-2 py-1 text-xs font-bold text-[#1e293b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ⬆️
                </button>
                <button
                  type="button"
                  disabled={index === drafts.length - 1}
                  onClick={() => moveItem(index, 1)}
                  title="নিচে নামান"
                  className="cursor-pointer rounded-[7px] border border-[#cbd5e1] bg-[#f1f5f9] px-2 py-1 text-xs font-bold text-[#1e293b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ⬇️
                </button>
                <span className="text-[0.78rem] text-[#6b7280]">৳</span>
                <input
                  type="number"
                  min="0"
                  value={p.price}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setDrafts((prev) =>
                      prev.map((d) => (d.id === p.id ? { ...d, price: val } : d))
                    );
                  }}
                  className="w-[74px] rounded-lg border border-[#cbd5e1] px-2 py-1 text-center font-bold text-[#ad1457]"
                />
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="cursor-pointer rounded-lg bg-gradient-to-b from-red-500 to-red-700 px-2 py-1 text-xs font-bold text-white"
                >
                  🗑️ মুছুন
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </ModalFrame>
  );
};
