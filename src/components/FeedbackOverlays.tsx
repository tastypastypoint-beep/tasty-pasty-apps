import React, { useEffect, useRef, useState } from "react";
import { ConfirmDialogOptions, ToastMessage } from "../types/pos";

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-[90] flex max-w-xs flex-col gap-2">
      {toasts.map((t) => {
        const colors =
          t.variant === "error"
            ? "border-red-300 bg-red-600 text-white"
            : t.variant === "success"
              ? "border-emerald-300 bg-emerald-600 text-white"
              : "border-pink-200 bg-[#831843] text-white";

        return (
          <div
            key={t.id}
            onClick={() => onDismiss(t.id)}
            className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-semibold shadow-lg transition ${colors}`}
          >
            {t.text}
          </div>
        );
      })}
    </div>
  );
};

interface PinModalProps {
  open: boolean;
  title: string;
  desc: string;
  placeholder: string;
  validator: (val: string) => { ok: boolean; message?: string };
  onCancel: () => void;
  onSubmit: (val: string) => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  open,
  title,
  desc,
  placeholder,
  validator,
  onCancel,
  onSubmit
}) => {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue("");
      setError("");
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, title, desc]);

  if (!open) return null;

  const handleConfirm = () => {
    const trimmed = value.trim();
    const check = validator(trimmed);
    if (!check.ok) {
      setError(check.message || "ভুল পিন!");
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-3.5">
      <div className="w-full max-w-[330px] rounded-[14px] border-[1.5px] border-[#fbcfe8] bg-[#fdf2f8] p-3.5 text-[#4a0d26] shadow-[0_10px_26px_rgba(173,20,87,0.22)]">
        <div className="mb-1 text-[0.98rem] font-bold text-[#ad1457]">{title}</div>
        <div className="mb-2.5 text-[0.8rem] leading-snug text-[#6b2140]">{desc}</div>
        <input
          ref={inputRef}
          type="password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleConfirm();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-[9px] border-[1.5px] border-[#f472b6] bg-white px-2.5 py-2 text-center text-[0.95rem] font-bold tracking-[3px] text-[#111827] outline-none focus:border-[#d81b60] focus:ring-3 focus:ring-[#d81b60]/15"
        />
        <div className="mt-1.5 min-h-[16px] text-[0.76rem] font-bold text-[#dc2626]">
          {error}
        </div>
        <div className="mt-2.5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[0.78rem] font-bold text-[#1f2937]"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3 py-1.5 text-[0.78rem] font-bold text-white"
          >
            কনফার্ম
          </button>
        </div>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  open: boolean;
  options: ConfirmDialogOptions | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  options,
  onCancel,
  onConfirm
}) => {
  if (!open || !options) return null;

  return (
    <div className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-3.5">
      <div className="w-full max-w-[360px] rounded-2xl border border-[#fbcfe8] bg-white p-4 shadow-xl">
        <div className="mb-1.5 text-base font-bold text-[#831843]">{options.title}</div>
        <div className="mb-4 text-sm leading-relaxed text-[#4b5563]">
          {options.message}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-1.5 text-xs font-bold text-[#1f2937] hover:bg-gray-50"
          >
            {options.cancelLabel || "না, বাতিল"}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold text-white ${
              options.danger
                ? "bg-gradient-to-b from-red-500 to-red-700"
                : "bg-gradient-to-br from-[#d81b60] to-[#ad1457]"
            }`}
          >
            {options.confirmLabel || "হ্যাঁ, নিশ্চিত"}
          </button>
        </div>
      </div>
    </div>
  );
};
