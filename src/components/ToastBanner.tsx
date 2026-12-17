"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ClipboardCheck, ShieldAlert } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  type?: "success" | "clipboard" | "warning";
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  clipboardSecondsLeft: number;
}

export function ToastBanner({
  toast,
  clipboardSecondsLeft,
}: ToastBannerProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2 pointer-events-none">
      <AnimatePresence>
        {clipboardSecondsLeft > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-auto glass-panel rounded-2xl px-4 py-2.5 flex items-center gap-2.5 border border-[#9B5CFF]/35 text-xs text-slate-200"
          >
            <ClipboardCheck className="w-4 h-4 text-[#B57BFF] shrink-0" />
            <span>
              Área de transferência será limpa em{" "}
              <strong className="font-mono text-white">
                {clipboardSecondsLeft}s
              </strong>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            className="pointer-events-auto glass-panel rounded-2xl px-4 py-3 flex items-center gap-2.5 border border-white/15 text-sm text-white shadow-2xl"
          >
            {toast.type === "warning" ? (
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
