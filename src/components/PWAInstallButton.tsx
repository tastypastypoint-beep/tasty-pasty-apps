import React, { useState } from "react";
import { usePWAInstall } from "../hooks/usePWAInstall";

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="glossy-btn inline-flex cursor-pointer items-center gap-1 rounded-full border-pink-200/70 bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e] px-2.5 py-0.5 text-[0.68rem] font-bold text-white transition hover:brightness-110 md:text-[0.76rem]"
      >
        📲 POS অ্যাপ ইনস্টল
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="glossy-btn inline-flex cursor-pointer items-center gap-1 rounded-full border-pink-200/70 bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e] px-2.5 py-0.5 text-[0.68rem] font-bold text-white transition hover:brightness-110 md:text-[0.76rem]"
        >
          📲 POS অ্যাপ ইনস্টল
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 text-left text-[#1f2937]">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
              <h3 className="text-base font-bold text-[#831843]">
                iPhone / iPad-এ POS অ্যাপ ইনস্টল করুন
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                ১. Safari-এর নিচে থাকা <strong>Share</strong> বাটনে চাপুন।
                <br />
                ২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-br from-[#d81b60] to-[#ad1457] py-2 text-sm font-bold text-white"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
