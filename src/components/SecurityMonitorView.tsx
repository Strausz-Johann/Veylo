"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Clock,
  CopyX,
  ShieldCheck,
  ShieldAlert,
  Pencil,
} from "lucide-react";
import type { DecryptedCredential } from "@/types/vault";
import { analyzeVaultHealth } from "@/lib/password";

interface SecurityMonitorViewProps {
  credentials: DecryptedCredential[];
  onEditCredential: (credential: DecryptedCredential) => void;
}

export function SecurityMonitorView({
  credentials,
  onEditCredential,
}: SecurityMonitorViewProps) {
  const report = analyzeVaultHealth(credentials);

  const weakCreds = credentials.filter((c) => report.weakIds.includes(c.id));
  const reusedCreds = credentials.filter((c) =>
    report.reusedIds.includes(c.id)
  );
  const oldCreds = credentials.filter((c) => report.oldIds.includes(c.id));
  const noTotpCreds = credentials.filter((c) => !c.totpSecret?.trim());

  const issueGroups = [
    {
      title: "Senhas Fracas",
      description: "Entropia abaixo de 60 bits — vulneráveis a força bruta.",
      icon: ShieldAlert,
      color: "text-rose-400",
      badgeBg: "bg-rose-500/15 text-rose-200 border-rose-500/30",
      items: weakCreds,
    },
    {
      title: "Senhas Reutilizadas",
      description:
        "Mesma senha usada em múltiplos serviços — alto risco em vazamentos.",
      icon: CopyX,
      color: "text-amber-400",
      badgeBg: "bg-amber-500/15 text-amber-200 border-amber-500/30",
      items: reusedCreds,
    },
    {
      title: "Senhas para Renovar (+90 dias)",
      description:
        "Credenciais sem rotação recente. Recomenda-se atualizar periodicamente.",
      icon: Clock,
      color: "text-orange-300",
      badgeBg: "bg-orange-500/15 text-orange-200 border-orange-500/30",
      items: oldCreds,
    },
    {
      title: "Sem Autenticação 2FA (TOTP)",
      description:
        "Adicione um segredo TOTP para gerar códigos de 6 dígitos diretamente no Veylo.",
      icon: AlertTriangle,
      color: "text-violet-300",
      badgeBg: "bg-violet-500/15 text-violet-200 border-violet-500/30",
      items: noTotpCreds,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white tracking-tight">
            Monitor de Segurança
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Auditoria 100% local executada sobre as credenciais descriptografadas
            na memória.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass-card text-sm">
          <ShieldCheck className="w-4 h-4 text-[#5EEAD4]" />
          <span className="text-slate-300">Índice atual:</span>
          <strong className="font-mono text-white">
            {report.healthPercent}%
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {issueGroups.map((group, index) => {
          const Icon = group.icon;
          return (
            <motion.section
              key={group.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card rounded-[20px] p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-5 h-5 ${group.color}`} />
                    <h2 className="text-[15px] font-semibold text-white">
                      {group.title}
                    </h2>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-mono border ${group.badgeBg}`}
                  >
                    {group.items.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  {group.description}
                </p>

                {group.items.length === 0 ? (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    Nenhum alerta encontrado nesta categoria.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {group.items.map((cred) => (
                      <li
                        key={cred.id}
                        className="glass-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {cred.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {cred.username}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEditCredential(cred)}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9B5CFF]/20 hover:bg-[#9B5CFF]/35 border border-[#9B5CFF]/35 text-xs font-medium text-violet-100 transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Corrigir
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
