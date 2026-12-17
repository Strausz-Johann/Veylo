"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  formatTotpCode,
  generateTotpCode,
  getTotpRemainingSeconds,
} from "@/lib/totp";

interface TotpBadgeProps {
  secret: string;
  onCopy: (code: string) => void;
}

export function TotpBadge({ secret, onCopy }: TotpBadgeProps) {
  const [code, setCode] = useState("••• •••");
  const [remaining, setRemaining] = useState(() => getTotpRemainingSeconds());

  useEffect(() => {
    let mounted = true;

    const refresh = async () => {
      const generated = await generateTotpCode(secret);
      if (mounted) {
        setCode(generated);
        setRemaining(getTotpRemainingSeconds());
      }
    };

    refresh();
    const interval = setInterval(() => {
      const secs = getTotpRemainingSeconds();
      setRemaining(secs);
      if (secs === 30) {
        refresh();
      }
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [secret]);

  const urgent = remaining <= 5;

  return (
    <button
      type="button"
      onClick={() => onCopy(code)}
      title={`Copiar código 2FA (renova em ${remaining}s)`}
      className="totp-chip rounded-xl px-3 py-1.5 inline-flex items-center gap-2 text-xs hover:border-[#B57BFF]/70 transition active:scale-[0.98] cursor-pointer group"
    >
      <span className="font-mono text-[13.5px] font-semibold tracking-wider text-white">
        {formatTotpCode(code)}
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-200/90">
        <ShieldCheck className="w-3.5 h-3.5 text-[#B57BFF]" />
        <span>2FA</span>
      </span>
      <span
        className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md ${
          urgent
            ? "bg-amber-500/25 text-amber-200"
            : "bg-white/[0.08] text-slate-300"
        }`}
      >
        {remaining}s
      </span>
    </button>
  );
}
