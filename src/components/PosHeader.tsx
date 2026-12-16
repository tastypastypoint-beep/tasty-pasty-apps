import React from "react";
import { SyncStatusMode } from "../types/pos";
import { PWAInstallButton } from "./PWAInstallButton";

interface PosHeaderProps {
  syncStatus: SyncStatusMode;
  dueCount: number;
  activeKitchenCount: number;
  onOpenAddProduct: () => void;
  onOpenStock: () => void;
  onOpenPrice: () => void;
  onOpenDue: () => void;
  onOpenReport: () => void;
  onOpenPayment: () => void;
  onOpenSeparateApps: () => void;
}

export const PosHeader: React.FC<PosHeaderProps> = ({
  syncStatus,
  dueCount,
  activeKitchenCount,
  onOpenAddProduct,
  onOpenStock,
  onOpenPrice,
  onOpenDue,
  onOpenReport,
  onOpenPayment,
  onOpenSeparateApps
}) => {
  const syncLabel =
    syncStatus === "live"
      ? "🔥 Firebase Live"
      : syncStatus === "offline"
        ? "💾 লোকাল (অফলাইন)"
        : "💾 লোকাল রেডি";

  return (
    <header className="no-print sticky top-0 z-20 bg-gradient-to-br from-[#d81b60] to-[#ad1457] p-3 text-white shadow-[0_4px_14px_rgba(0,0,0,0.12)] md:px-5 md:py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[1.05rem] font-bold leading-tight md:text-[1.4rem]">
            Tasty &amp; Pasty Point
          </div>
          <div className="mt-0.5 text-[0.74rem] leading-tight opacity-95 md:text-[0.85rem]">
            SR Office Puthia, Rajshahi
          </div>
          <div className="mt-0.5 text-[0.74rem] leading-tight opacity-95 md:text-[0.85rem]">
            ফোন: ০১৩১৬০৮০৯৬০
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[0.68rem]">
              {syncLabel}
            </div>
            <button
              type="button"
              onClick={onOpenSeparateApps}
              className="glossy-btn inline-flex cursor-pointer items-center gap-1 rounded-full border-emerald-200/60 bg-gradient-to-b from-[#047857] via-[#065f46] to-[#022c22] px-2.5 py-0.5 text-[0.68rem] font-bold text-emerald-50 transition hover:brightness-110 md:text-[0.76rem]"
            >
              🍳 কিচেন ({activeKitchenCount}) • আলাদা অ্যাপ
            </button>
            <PWAInstallButton />
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-1.5 md:grid-cols-6 md:gap-2">
          <button
            type="button"
            onClick={onOpenAddProduct}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-gradient-to-b from-[#6e1532] via-[#3a0718] to-[#1d020b] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-white transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            ➕ নতুন পণ্য
          </button>
          <button
            type="button"
            onClick={onOpenStock}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-gradient-to-b from-[#6e1532] via-[#3a0718] to-[#1d020b] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-white transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            📦 স্টক
          </button>
          <button
            type="button"
            onClick={onOpenPrice}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-gradient-to-b from-[#6e1532] via-[#3a0718] to-[#1d020b] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-white transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            💲 মূল্য
          </button>
          <button
            type="button"
            onClick={onOpenDue}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] border-yellow-300/55 bg-gradient-to-b from-[#742712] via-[#3e1107] to-[#1e0602] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-[#fff3c4] transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            📒 বাকি (<span>{dueCount}</span>)
          </button>
          <button
            type="button"
            onClick={onOpenReport}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-gradient-to-b from-[#6e1532] via-[#3a0718] to-[#1d020b] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-white transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            📊 রিপোর্ট
          </button>
          <button
            type="button"
            onClick={onOpenPayment}
            className="glossy-btn inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-gradient-to-b from-[#6e1532] via-[#3a0718] to-[#1d020b] px-2 py-1.5 text-[0.7rem] font-bold leading-tight text-white transition hover:brightness-110 md:gap-1.5 md:rounded-[11px] md:px-3 md:py-2 md:text-[0.84rem]"
          >
            💳 পেমেন্ট
          </button>
        </div>
      </div>
    </header>
  );
};
