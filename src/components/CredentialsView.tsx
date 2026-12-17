"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  Star,
  Plus,
  Users,
  User,
} from "lucide-react";
import type { DecryptedCredential, VaultCategory } from "@/types/vault";
import { CATEGORY_META } from "@/lib/category-meta";
import { evaluatePasswordStrength } from "@/lib/password";
import { TotpBadge } from "./TotpBadge";

interface CredentialsViewProps {
  title: string;
  subtitle: string;
  credentials: DecryptedCredential[];
  searchQuery: string;
  onCopySecret: (value: string, label: string, target: string) => void;
  onEditCredential: (credential: DecryptedCredential) => void;
  onToggleFavorite: (credential: DecryptedCredential) => void;
  onNewCredential: () => void;
}

export function CredentialsView({
  title,
  subtitle,
  credentials,
  searchQuery,
  onCopySecret,
  onEditCredential,
  onToggleFavorite,
  onNewCredential,
}: CredentialsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    VaultCategory | "todas"
  >("todas");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return credentials.filter((c) => {
      if (selectedCategory !== "todas" && c.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        (c.url ?? "").toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [credentials, selectedCategory, searchQuery]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onNewCredential}
          className="violet-btn self-start sm:self-auto px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Adicionar credencial
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setSelectedCategory("todas")}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
            selectedCategory === "todas"
              ? "bg-[#9B5CFF]/25 text-white border border-[#9B5CFF]/50"
              : "bg-white/[0.04] text-slate-400 border border-white/[0.07] hover:text-white"
          }`}
        >
          Todas ({credentials.length})
        </button>
        {(Object.keys(CATEGORY_META) as VaultCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
              selectedCategory === cat
                ? "bg-[#9B5CFF]/25 text-white border border-[#9B5CFF]/50"
                : "bg-white/[0.04] text-slate-400 border border-white/[0.07] hover:text-white"
            }`}
          >
            {CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-[22px] p-10 text-center">
          <p className="text-base font-medium text-white">
            Nenhuma credencial encontrada
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Ajuste o filtro ou adicione uma nova senha criptografada ao cofre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((cred, idx) => {
            const meta = CATEGORY_META[cred.category] ?? CATEGORY_META.pessoal;
            const CatIcon = meta.icon;
            const strength = evaluatePasswordStrength(cred.password);
            const isRevealed = Boolean(revealedIds[cred.id]);

            return (
              <motion.div
                key={cred.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.2) }}
                className="glass-card rounded-[20px] p-5 hover:border-[#9B5CFF]/35 transition flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <CatIcon className={`w-5 h-5 ${meta.accent}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-white truncate">
                          {cred.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/[0.06] text-slate-300">
                          {cred.vaultScope === "equipe" ? (
                            <>
                              <Users className="w-2.5 h-2.5 text-violet-300" />
                              Equipe
                            </>
                          ) : (
                            <>
                              <User className="w-2.5 h-2.5 text-sky-300" />
                              Pessoal
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {cred.username}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(cred)}
                      title={
                        cred.isFavorite
                          ? "Remover dos favoritos"
                          : "Marcar como favorito"
                      }
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                        cred.isFavorite
                          ? "text-amber-400 bg-amber-400/10"
                          : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.06]"
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          cred.isFavorite ? "fill-amber-400" : ""
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditCredential(cred)}
                      title="Editar credencial"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-2">
                  <div className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm text-slate-200 truncate">
                      {isRevealed ? cred.password : "••••••••••••••"}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/[0.05]"
                        style={{ color: strength.color }}
                      >
                        {strength.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleReveal(cred.id)}
                        className="text-slate-400 hover:text-white transition cursor-pointer"
                        aria-label="Mostrar ou ocultar senha"
                      >
                        {isRevealed ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  {cred.notes && (
                    <p className="text-xs text-slate-400 line-clamp-1 px-1">
                      {cred.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {cred.totpSecret ? (
                    <TotpBadge
                      secret={cred.totpSecret}
                      onCopy={(code) =>
                        onCopySecret(code, "Token 2FA copiado", cred.title)
                      }
                    />
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      {meta.label}
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onCopySecret(
                          cred.username,
                          "Usuário copiado",
                          cred.title
                        )
                      }
                      className="px-2.5 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-medium text-slate-300 hover:text-white transition cursor-pointer"
                    >
                      Usuário
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCopySecret(cred.password, "Senha copiada", cred.title)
                      }
                      title="Copiar senha"
                      className="px-2.5 h-8 rounded-lg bg-[#9B5CFF]/20 hover:bg-[#9B5CFF]/30 border border-[#9B5CFF]/35 text-[11px] font-medium text-violet-100 inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Senha
                    </button>
                    {cred.url && (
                      <a
                        href={cred.url}
                        target="_blank"
                        rel="noreferrer"
                        title={`Abrir ${cred.url}`}
                        className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
