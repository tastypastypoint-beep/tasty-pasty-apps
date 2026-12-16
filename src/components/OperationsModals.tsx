import React, { useRef, useState } from "react";
import { OrderRecord, PaymentProvider, PaymentQr } from "../types/pos";
import { MONTH_NAMES, compressImageFile, summarizeOrders } from "../utils/posHelpers";
import { ModalFrame } from "./ProductModals";

interface DueModalProps {
  open: boolean;
  dueOrders: OrderRecord[];
  onClose: () => void;
  onSettleDue: (index: number) => void;
}

export const DueModal: React.FC<DueModalProps> = ({
  open,
  dueOrders,
  onClose,
  onSettleDue
}) => {
  return (
    <ModalFrame
      open={open}
      title="📒 বাকির হিসাব"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
        >
          বন্ধ করুন
        </button>
      }
    >
      {dueOrders.length === 0 ? (
        <p className="text-[0.78rem] text-[#6b7280]">কোনো বাকির হিসাব নেই।</p>
      ) : (
        dueOrders.map((d, idx) => (
          <div
            key={`${d.invoice}-${idx}`}
            className="mb-2 flex items-center justify-between gap-2.5 rounded-[10px] border border-[#e5e7eb] px-3 py-2.5 text-[0.88rem]"
          >
            <div>
              <strong>{d.customer}</strong>{" "}
              <span className="text-[0.78rem] text-[#6b7280]">(#{d.invoice})</span>
              <div className="text-[0.78rem] text-[#6b7280]">বাকি: ৳ {d.due}</div>
            </div>
            <button
              type="button"
              onClick={() => onSettleDue(idx)}
              className="cursor-pointer rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-3 py-1.5 text-xs font-bold text-white"
            >
              পরিশোধ
            </button>
          </div>
        ))
      )}
    </ModalFrame>
  );
};

interface ReportModalProps {
  open: boolean;
  sales: OrderRecord[];
  archiveSales: OrderRecord[];
  onClose: () => void;
  onChangeAdminPin: () => void;
  onClearReports: () => void;
  onResetArchiveSales: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  sales,
  archiveSales,
  onClose,
  onChangeAdminPin,
  onClearReports,
  onResetArchiveSales
}) => {
  const [selectedYear, setSelectedYear] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("ALL");

  const sessionStats = summarizeOrders(sales);

  const years = Array.from(
    new Set(archiveSales.map((o) => o.year).filter(Boolean))
  )
    .sort()
    .reverse();

  const activeYear =
    years.length > 0 && selectedYear !== "ALL" && !years.includes(selectedYear)
      ? "ALL"
      : selectedYear;

  const filteredArchive = archiveSales.filter((o) => {
    const yearOk = activeYear === "ALL" || o.year === activeYear;
    const monthOk = selectedMonth === "ALL" || o.month === selectedMonth;
    return yearOk && monthOk;
  });

  const archiveStats = summarizeOrders(filteredArchive);

  return (
    <ModalFrame
      open={open}
      title="📊 বিক্রির রিপোর্ট"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onChangeAdminPin}
            className="cursor-pointer rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold text-[#1f2937]"
          >
            🔐 পিন পরিবর্তন করুন
          </button>
          <button
            type="button"
            onClick={onClearReports}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-red-500 to-red-700 px-3 py-2 text-xs font-bold text-white"
          >
            সব রিপোর্ট রিসেট করুন
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            বন্ধ করুন
          </button>
        </>
      }
    >
      <div className="mb-1.5 text-[0.78rem] font-bold text-[#6b7280]">
        বর্তমান রিপোর্ট (রিসেট করলে এটি মুছে যাবে)
      </div>
      <div className="mb-2.5 flex items-center justify-between rounded-xl border border-[#fbcfe8] bg-[#fdf2f8] p-3 font-bold">
        <span>মোট বিক্রি</span>
        <span>৳ {sessionStats.totalSales}</span>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2.5">
        <div className="flex flex-col items-start gap-1 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] p-3 font-bold text-[#065f46]">
          <span>নগদ ক্যাশ</span>
          <span>৳ {sessionStats.cashReceived}</span>
        </div>
        <div className="flex flex-col items-start gap-1 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3 font-bold text-[#92400e]">
          <span>মোট বাকি</span>
          <span>৳ {sessionStats.totalDue}</span>
        </div>
      </div>

      {sales.length === 0 ? (
        <p className="text-[0.78rem] text-[#6b7280]">
          বর্তমান সেশনের কোনো বিক্রির রিপোর্ট নেই।
        </p>
      ) : (
        sales
          .slice()
          .reverse()
          .map((s) => (
            <div
              key={s.invoice}
              className="mb-2 flex items-center justify-between gap-2.5 rounded-[10px] border border-[#e5e7eb] px-3 py-2.5 text-[0.88rem]"
            >
              <div>
                <strong>#{s.invoice}</strong> — {s.customer}{" "}
                <span className="text-[0.78rem] text-[#6b7280]">
                  ({s.deliveryType || "Cash Delivery"}
                  {s.dueSettled ? " • বাকি পরিশোধিত" : ""})
                </span>
                <div className="text-[0.78rem] text-[#6b7280]">
                  {s.date}
                  {Number(s.discount) > 0 ? ` • ছাড়: ৳ ${s.discount}` : ""}
                </div>
              </div>
              <div className="text-right">
                <strong>৳ {s.total}</strong>
                <div className="text-[0.78rem] text-[#6b7280]">
                  বাকি: ৳ {Number(s.due) || 0}
                </div>
              </div>
            </div>
          ))
      )}

      <div className="mt-3.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] p-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="text-[0.95rem] font-bold">🗓️ চলমান হিসাব</div>
          <button
            type="button"
            onClick={onResetArchiveSales}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-red-500 to-red-700 px-2.5 py-1 text-[0.74rem] font-bold text-white"
          >
            চলমান হিসাব রিসেট করুন
          </button>
        </div>
        <div className="text-[0.78rem] text-[#6b7280]">
          মোট সংরক্ষিত মেমো: {filteredArchive.length}টি
        </div>

        <div className="my-2.5 flex flex-wrap gap-2">
          <select
            value={activeYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[0.84rem] font-semibold"
          >
            <option value="ALL">সব বছর</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[0.84rem] font-semibold"
          >
            <option value="ALL">সব মাস</option>
            {Object.entries(MONTH_NAMES).map(([m, label]) => (
              <option key={m} value={m}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-2 flex items-center justify-between rounded-xl border border-[#fbcfe8] bg-[#fdf2f8] p-3 font-bold">
          <span>মোট বিক্রি</span>
          <span>৳ {archiveStats.totalSales}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col items-start gap-1 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] p-3 font-bold text-[#065f46]">
            <span>নগদ ক্যাশ</span>
            <span>৳ {archiveStats.cashReceived}</span>
          </div>
          <div className="flex flex-col items-start gap-1 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3 font-bold text-[#92400e]">
            <span>মোট বাকি</span>
            <span>৳ {archiveStats.totalDue}</span>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
};

interface PaymentModalProps {
  open: boolean;
  paymentQr: PaymentQr;
  cartTotal: number;
  onClose: () => void;
  onUpdateQr: (provider: PaymentProvider, dataUrl: string) => void;
  onRemoveQr: (provider: PaymentProvider) => void;
  onError: (msg: string) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  paymentQr,
  cartTotal,
  onClose,
  onUpdateQr,
  onRemoveQr,
  onError
}) => {
  const [provider, setProvider] = useState<PaymentProvider>("bkash");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isBkash = provider === "bkash";
  const providerLabel = isBkash ? "বিকাশ (bKash)" : "নগদ (Nagad)";
  const imgData = paymentQr[provider] || "";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedBase64 = await compressImageFile(file);
      onUpdateQr(provider, compressedBase64);
    } catch {
      onError("ছবিটি লোড করা যায়নি, অন্য একটি ছবি চেষ্টা করুন।");
    }
  };

  return (
    <ModalFrame
      open={open}
      title="💳 QR পেমেন্ট"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              if (fileInputRef.current) {
                fileInputRef.current.value = "";
                fileInputRef.current.click();
              }
            }}
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
          >
            📷 QR ছবি আপলোড করুন
          </button>
          <button
            type="button"
            onClick={() => onRemoveQr(provider)}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-red-500 to-red-700 px-3 py-2 text-xs font-bold text-white"
          >
            🗑️ QR মুছুন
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
      <div className="mb-3.5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setProvider("bkash")}
          className={`cursor-pointer rounded-xl border-2 border-[#e2136e] p-3 text-[0.95rem] font-bold transition ${
            isBkash
              ? "bg-gradient-to-br from-[#e2136e] to-[#9d0b4b] text-white"
              : "bg-[#fff0f6] text-[#b80b56]"
          }`}
        >
          📱 বিকাশ (bKash)
        </button>
        <button
          type="button"
          onClick={() => setProvider("nagad")}
          className={`cursor-pointer rounded-xl border-2 border-[#ec1d24] p-3 text-[0.95rem] font-bold transition ${
            !isBkash
              ? "bg-gradient-to-br from-[#f36f21] to-[#c9181e] text-white"
              : "bg-[#fff5f2] text-[#c9181e]"
          }`}
        >
          📲 নগদ (Nagad)
        </button>
      </div>

      <div className="rounded-[14px] border-[1.5px] border-dashed border-[#cbd5e1] bg-[#fafafa] p-3.5 text-center">
        <div className="text-base font-bold">{providerLabel} QR কোড</div>
        {cartTotal > 0 && (
          <div className="mt-1 font-bold text-[#ad1457]">
            পরিশোধযোগ্য বিল: ৳ {cartTotal}
          </div>
        )}

        {imgData ? (
          <>
            <img
              src={imgData}
              alt={`${providerLabel} QR Code`}
              className="mx-auto my-2.5 block max-h-[260px] w-full max-w-[240px] rounded-[10px] border border-[#e5e7eb] bg-white object-contain"
            />
            <div className="text-[0.78rem] text-[#6b7280]">
              কাস্টমারকে এই QR কোড স্ক্যান করে পেমেন্ট করতে বলুন
            </div>
          </>
        ) : (
          <div className="my-2.5 rounded-[10px] border border-[#e5e7eb] bg-white px-3 py-7 text-[0.88rem] text-[#6b7280]">
            এখনো {providerLabel}-এর QR কোডের ছবি আপলোড করা হয়নি।
            <br />
            নিচের <strong>📷 QR ছবি আপলোড করুন</strong> বাটনে চাপুন।
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </ModalFrame>
  );
};

interface SeparateAppsModalProps {
  open: boolean;
  activeKitchenCount: number;
  onClose: () => void;
  onCopyLink: (path: string, label: string) => void;
}

export const SeparateAppsModal: React.FC<SeparateAppsModalProps> = ({
  open,
  activeKitchenCount,
  onClose,
  onCopyLink
}) => {
  return (
    <ModalFrame
      open={open}
      title="📦 আলাদা POS ও কিচেন অ্যাপ"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3.5 py-2 text-xs font-bold text-white"
        >
          বন্ধ করুন
        </button>
      }
    >
      <p className="mb-3 text-[0.84rem] leading-relaxed text-[#4b5563]">
        POS এবং কিচেন—দুইটিই এখন সম্পূর্ণ আলাদা অ্যাপ হিসেবে তৈরি আছে। প্রতিটির লিংক আলাদা ট্যাবে খুলে মোবাইল বা কম্পিউটারে আলাদা অ্যাপ হিসেবে ইনস্টল অথবা HTML ফাইল ডাউনলোড করতে পারবেন।
      </p>

      <div className="mb-3 rounded-xl border border-[#f9a8d4] bg-[#fff1f7] p-3.5">
        <div className="mb-1 text-base font-bold text-[#831843]">
          🛒 ১. POS অ্যাপ (শুধু বিলিং ও ম্যানেজমেন্ট)
        </div>
        <div className="mb-2.5 text-xs text-[#6b7280]">
          লিংক: <strong>pos.html</strong>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="./pos.html"
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer rounded-lg bg-[#831843] px-3 py-1.5 text-xs font-bold text-white no-underline hover:bg-[#9d174d]"
          >
            🚀 POS অ্যাপ খুলুন
          </a>
          <button
            type="button"
            onClick={() => onCopyLink("./pos.html", "POS অ্যাপ")}
            className="cursor-pointer rounded-lg border border-[#f472b6] bg-white px-3 py-1.5 text-xs font-bold text-[#ad1457] hover:bg-pink-50"
          >
            🔗 লিংক কপি
          </button>
          <a
            href="./pos.html"
            download="tasty-pasty-pos.html"
            className="cursor-pointer rounded-lg bg-gradient-to-br from-[#d81b60] to-[#ad1457] px-3 py-1.5 text-xs font-bold text-white no-underline"
          >
            📥 HTML ডাউনলোড
          </a>
        </div>
      </div>

      <div className="rounded-xl border border-[#6ee7b7] bg-[#ecfdf5] p-3.5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-base font-bold text-[#065f46]">
            🍳 ২. কিচেন অ্যাপ (শুধু কিচেন অর্ডার)
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#047857]">
            সক্রিয়: {activeKitchenCount}টি
          </span>
        </div>
        <div className="mb-2.5 text-xs text-[#047857]">
          লিংক: <strong>kitchen.html</strong>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="./kitchen.html"
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer rounded-lg bg-[#065f46] px-3 py-1.5 text-xs font-bold text-white no-underline hover:bg-[#047857]"
          >
            🚀 কিচেন অ্যাপ খুলুন
          </a>
          <button
            type="button"
            onClick={() => onCopyLink("./kitchen.html", "কিচেন অ্যাপ")}
            className="cursor-pointer rounded-lg border border-[#34d399] bg-white px-3 py-1.5 text-xs font-bold text-[#065f46] hover:bg-emerald-50"
          >
            🔗 লিংক কপি
          </button>
          <a
            href="./kitchen.html"
            download="tasty-pasty-kitchen.html"
            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-3 py-1.5 text-xs font-bold text-white no-underline"
          >
            📥 HTML ডাউনলোড
          </a>
        </div>
      </div>
    </ModalFrame>
  );
};

