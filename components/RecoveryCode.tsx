"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { ICON } from "@/lib/ui";

/** Kurtarma kodunu büyük, okunur biçimde gösterir; tek dokunuşla kopyalanır. */
export default function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Panoya erişim yoksa kullanıcı kodu elle seçebilir
    }
  }
  return (
    <div className="rounded-2xl border-2 border-dashed border-bee-300 bg-bee-50 p-5 text-center">
      <p className="text-xs font-semibold tracking-wide text-bee-700 uppercase">Kurtarma kodun</p>
      <p className="mt-2 font-mono text-[20px] font-bold tracking-[0.04em] whitespace-nowrap text-ink select-all sm:text-2xl">{code}</p>
      <button type="button" onClick={copy} className="btn btn-secondary btn-sm mt-4">
        {copied ? <Check size={16} {...ICON} /> : <Copy size={16} {...ICON} />}
        {copied ? "Kopyalandı" : "Kopyala"}
      </button>
    </div>
  );
}
