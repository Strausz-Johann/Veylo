"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Pencil, Search, ShieldCheck, X } from "lucide-react";
import type { DecryptedCredential } from "@/types/vault";
import { CATEGORY_META } from "@/lib/category-meta";
import { generateTotpCode } from "@/lib/totp";

interface SearchPaletteProps {
  isOpen: boolean;
  credentials: DecryptedCredential[];
  onClose: () => void;
  onCopySecret: (value: string, label: string, target: string) => void;
  onEditCredential: (credential: DecryptedCredential) => void;
}

export function SearchPalette({
  isOpen,
  credentials,
  onClose,
  onCopySecret,
  onEditCredential,
}: SearchPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (isOpen) setQuery("");
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return credentials.slice(0, 6);
    return credentials.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        (c.url ?? "").toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [credentials, query]);

  const handleCopyTotp = async (cred: DecryptedCredential) => {
    if (!cred.totpSecret) return;
    const code = await generateTotpCode(cred.totpSecret);
    onCopySecret(code, "Token 2FA copiado", cred.title);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-[580px] glass-panel rounded-[22px] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
              <Search className="w-4 h-4 text-[#9B5CFF] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                placeholder="Buscar por nome, usuário, URL ou categoria..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2.5 space-y-1">
              {results.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-8">
                  Nenhuma credencial corresponde a &ldquo;{query}&rdquo;.
                </p>
              ) : (
                results.map((cred) => {
                  const meta =
                    CATEGORY_META[cred.category] ?? CATEGORY_META.pessoal;
                  const CatIcon = meta.icon;
                  return (
                    <div
                      key={cred.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.06] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center shrink-0">
                          <CatIcon className={`w-4 h-4 ${meta.accent}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {cred.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {cred.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onCopySecret(
                              cred.password,
                              "Senha copiada",
                              cred.title
                            );
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#9B5CFF]/20 hover:bg-[#9B5CFF]/35 text-xs font-medium text-violet-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          Senha
                        </button>
                        {cred.totpSecret && (
                          <button
                            type="button"
                            onClick={() => handleCopyTotp(cred)}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-xs font-medium text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShieldCheck className="w-3 h-3 text-[#B57BFF]" />
                            2FA
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditCredential(cred);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
