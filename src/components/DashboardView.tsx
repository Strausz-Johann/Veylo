"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Pencil,
} from "lucide-react";
import type { ActivityItem, DecryptedCredential, NavSection } from "@/types/vault";
import {
  analyzeVaultHealth,
  evaluatePasswordStrength,
  generatePassword,
} from "@/lib/password";
import { CATEGORY_META, formatRelativeTimePtBr } from "@/lib/category-meta";
import { TotpBadge } from "./TotpBadge";

interface DashboardViewProps {
  credentials: DecryptedCredential[];
  activities: ActivityItem[];
  onCopySecret: (value: string, label: string, target: string) => void;
  onEditCredential: (credential: DecryptedCredential) => void;
  onNewCredential: () => void;
  onNavigate: (section: NavSection) => void;
  onLoadDemoSeed?: () => void;
}

export function DashboardView({
  credentials,
  activities,
  onCopySecret,
  onEditCredential,
  onNewCredential,
  onNavigate,
  onLoadDemoSeed,
}: DashboardViewProps) {
  const health = analyzeVaultHealth(credentials);

  // Quick generator state
  const [quickPassword, setQuickPassword] = useState("xK9#mP2$vL8@qR4!");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setQuickPassword(
      generatePassword({
        length: 16,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      })
    );
  }, []);

  const quickStrength = evaluatePasswordStrength(quickPassword);

  const regenerateQuick = () => {
    setQuickPassword(
      generatePassword({
        length: 16,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      })
    );
  };

  // Circular gauge geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (health.healthPercent / 100) * circumference;

  // Quick access cards: favorites first, up to 3
  const quickAccessList = [...credentials]
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite))
    .slice(0, 3);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Top Bento Row: Saúde do Cofre + Gerador Rápido */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Saúde do Cofre */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="xl:col-span-8 glass-card rounded-[22px] p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[17px] font-semibold text-white tracking-tight">
              Saúde do Cofre
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("security")}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 transition cursor-pointer"
            >
              Ver diagnóstico completo →
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-7">
            {/* Circular Gauge (Violet -> Cyan gradient) */}
            <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
              <svg
                className="w-full h-full -rotate-90 drop-shadow-[0_0_18px_rgba(155,92,255,0.35)]"
                viewBox="0 0 140 140"
              >
                <defs>
                  <linearGradient
                    id="vaultHealthGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#9B5CFF" />
                    <stop offset="55%" stopColor="#818CF8" />
                    <stop offset="100%" stopColor="#5EEAD4" />
                  </linearGradient>
                </defs>
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="10"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="url(#vaultHealthGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[28px] font-bold text-white leading-none tracking-tight">
                  {health.healthPercent}%
                </span>
                <span className="text-[11px] text-slate-400 mt-1.5 font-medium">
                  {health.healthLabel}
                </span>
              </div>
            </div>

            {/* 3 Mini Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1 w-full">
              <button
                type="button"
                onClick={() => onNavigate("all")}
                className="glass-subcard rounded-2xl p-4 text-left hover:border-white/15 transition cursor-pointer"
              >
                <p className="text-2xl font-bold text-white font-mono">
                  {health.total}
                </p>
                <p className="text-xs text-slate-400 mt-1">Credenciais</p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("security")}
                className="glass-subcard rounded-2xl p-4 text-left hover:border-white/15 transition cursor-pointer"
              >
                <p className="text-2xl font-bold text-white font-mono flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      health.weakCount + health.reusedCount === 0
                        ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                        : "bg-rose-400 shadow-[0_0_8px_#fb7185]"
                    }`}
                  />
                  {health.weakCount + health.reusedCount}
                </p>
                <p className="text-xs text-slate-400 mt-1">Fracas / Alerta</p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("security")}
                className="glass-subcard rounded-2xl p-4 text-left hover:border-white/15 transition cursor-pointer"
              >
                <p className="text-2xl font-bold text-white font-mono flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      health.oldCount > 0
                        ? "bg-amber-400 shadow-[0_0_8px_#fbbf24]"
                        : "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    }`}
                  />
                  {health.oldCount}
                </p>
                <p className="text-xs text-slate-400 mt-1">Para Renovar</p>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Gerador Rápido */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="xl:col-span-4 glass-card rounded-[22px] p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[17px] font-semibold text-white tracking-tight">
              Gerador Rápido
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("generator")}
              className="text-xs text-slate-400 hover:text-violet-300 transition cursor-pointer"
            >
              Personalizar
            </button>
          </div>

          <div className="glass-subcard rounded-2xl px-4 py-4 font-mono text-[15px] text-white tracking-wide text-center break-all select-all">
            {quickPassword}
          </div>

          <div className="mt-5 flex items-end justify-between gap-3">
            <div className="flex-1">
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((seg) => (
                  <div
                    key={seg}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor:
                        seg <= quickStrength.segments
                          ? "#9B5CFF"
                          : "rgba(255,255,255,0.1)",
                    }}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                <span className="text-slate-200 font-medium">
                  {quickStrength.label}
                </span>{" "}
                · <span className="font-mono">{quickStrength.bits} bits</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onCopySecret(
                    quickPassword,
                    "Senha gerada copiada",
                    "Gerador Rápido"
                  )
                }
                title="Copiar senha gerada"
                className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] flex items-center justify-center text-slate-200 transition active:scale-95 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={regenerateQuick}
                title="Gerar nova senha"
                className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] flex items-center justify-center text-slate-200 transition active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.section>
      </div>

      {/* Acesso Rápido */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-white tracking-tight">
            Acesso Rápido
          </h2>
          {credentials.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate("all")}
              className="text-xs font-medium text-slate-400 hover:text-violet-300 transition cursor-pointer"
            >
              Ver todas ({credentials.length})
            </button>
          )}
        </div>

        {quickAccessList.length === 0 ? (
          <div className="glass-card rounded-[22px] p-8 text-center">
            <Sparkles className="w-8 h-8 text-[#9B5CFF] mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">
              Seu cofre ainda está vazio
            </h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              Adicione sua primeira credencial criptografada ou carregue dados
              fictícios de demonstração para explorar o Veylo.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={onNewCredential}
                className="violet-btn rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                + Nova Senha
              </button>
              {onLoadDemoSeed && (
                <button
                  type="button"
                  onClick={onLoadDemoSeed}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 transition cursor-pointer"
                >
                  Carregar dados de demonstração
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {quickAccessList.map((cred, index) => {
              const meta = CATEGORY_META[cred.category] ?? CATEGORY_META.pessoal;
              const CatIcon = meta.icon;
              const isRevealed = Boolean(revealedIds[cred.id]);

              return (
                <motion.div
                  key={cred.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: index * 0.04 }}
                  className="glass-card rounded-[20px] p-5 hover:border-[#9B5CFF]/35 transition group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0">
                        <CatIcon className={`w-5 h-5 ${meta.accent}`} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-white truncate">
                          {cred.title}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {cred.username}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditCredential(cred)}
                      title="Editar credencial"
                      className="w-8 h-8 rounded-lg text-slate-500 hover:text-white hover:bg-white/[0.07] flex items-center justify-center transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Masked / Revealed Password Bar */}
                  <div className="mt-4 glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm text-slate-200 truncate">
                      {isRevealed ? cred.password : "••••••••••••••"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleReveal(cred.id)}
                      title={isRevealed ? "Ocultar senha" : "Revelar senha"}
                      className="text-slate-400 hover:text-white transition cursor-pointer shrink-0"
                    >
                      {isRevealed ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Bottom row: TOTP 2FA chip + copy + link */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    {cred.totpSecret ? (
                      <TotpBadge
                        secret={cred.totpSecret}
                        onCopy={(code) =>
                          onCopySecret(
                            code,
                            "Token 2FA copiado",
                            cred.title
                          )
                        }
                      />
                    ) : (
                      <span className="text-[11px] text-slate-500 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                        Sem 2FA configurado
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onCopySecret(
                            cred.password,
                            "Senha copiada",
                            cred.title
                          )
                        }
                        title="Copiar senha"
                        className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>

                      {cred.url && (
                        <a
                          href={cred.url}
                          target="_blank"
                          rel="noreferrer"
                          title={`Abrir ${cred.url}`}
                          className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Atividade Recente */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.08 }}
        className="glass-card rounded-[22px] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-[16px] font-semibold text-white tracking-tight">
            Atividade Recente
          </h2>

          <span className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9B5CFF]" />
            <span>Criptografia E2E · AES-256</span>
          </span>
        </div>

        {activities.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma atividade registrada ainda.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {activities.slice(0, 5).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 text-[13.5px] text-slate-300 py-1 border-b border-white/[0.04] last:border-0"
              >
                <div className="truncate">
                  <span className="font-medium text-slate-100">
                    {item.target}
                  </span>
                  <span className="text-slate-500 mx-2">—</span>
                  <span className="text-slate-300">{item.action}</span>
                  <span className="text-slate-500 mx-2">—</span>
                  <span className="text-slate-400">
                    {formatRelativeTimePtBr(item.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </motion.section>
    </div>
  );
}
