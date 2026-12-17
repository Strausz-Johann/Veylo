"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { VeyloLogo } from "./VeyloLogo";
import { evaluatePasswordStrength } from "@/lib/password";
import {
  createVerifier,
  deriveVaultKey,
  generateSaltBase64,
  PBKDF2_ITERATIONS,
  verifyVaultKey,
} from "@/lib/crypto";
import { vaultStorage } from "@/lib/vault-storage";
import type { VaultStatusResponse } from "@/types/vault";

interface LockScreenProps {
  vaultStatus: VaultStatusResponse;
  onUnlock: (params: {
    key: CryptoKey;
    ownerName: string;
    ownerEmail: string;
    autoLockMinutes: number;
    loadDemoSeed?: boolean;
  }) => Promise<void>;
}

export function LockScreen({ vaultStatus, onUnlock }: LockScreenProps) {
  const isSetup = !vaultStatus.initialized;
  const [ownerName, setOwnerName] = useState("Lucas Andrade");
  const [masterPassword, setMasterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [includeDemoSeed, setIncludeDemoSeed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(masterPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!masterPassword) {
      setError("Informe sua Senha Mestra para continuar.");
      return;
    }

    if (isSetup) {
      if (masterPassword.length < 8) {
        setError("A Senha Mestra deve ter pelo menos 8 caracteres.");
        return;
      }
      if (masterPassword !== confirmPassword) {
        setError("As senhas não conferem. Verifique e tente novamente.");
        return;
      }
    }

    setLoading(true);
    try {
      if (isSetup) {
        const salt = generateSaltBase64(16);
        const key = await deriveVaultKey(
          masterPassword,
          salt,
          PBKDF2_ITERATIONS
        );
        const { verifierCiphertext, verifierIv } = await createVerifier(key);

        await vaultStorage.initVault({
          salt,
          iterations: PBKDF2_ITERATIONS,
          verifierCiphertext,
          verifierIv,
          ownerName: ownerName.trim() || "Lucas Andrade",
          ownerEmail: "lucas@kairo.tech",
          autoLockMinutes: 10,
        });

        await onUnlock({
          key,
          ownerName: ownerName.trim() || "Lucas Andrade",
          ownerEmail: "lucas@kairo.tech",
          autoLockMinutes: 10,
          loadDemoSeed: includeDemoSeed,
        });
      } else if (vaultStatus.config) {
        const key = await deriveVaultKey(
          masterPassword,
          vaultStatus.config.salt,
          vaultStatus.config.iterations
        );
        const valid = await verifyVaultKey(
          key,
          vaultStatus.config.verifierCiphertext,
          vaultStatus.config.verifierIv
        );

        if (!valid) {
          setError("Senha Mestra incorreta. Nenhuma chave foi liberada.");
          setLoading(false);
          return;
        }

        await onUnlock({
          key,
          ownerName: vaultStatus.config.ownerName,
          ownerEmail: vaultStatus.config.ownerEmail,
          autoLockMinutes: vaultStatus.config.autoLockMinutes,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao abrir o cofre."
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen veylo-ambient-bg flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-[460px] glass-panel rounded-[24px] p-7 sm:p-9 relative overflow-hidden"
      >
        {/* Top violet highlight bar */}
        <div
          className="absolute top-0 inset-x-0 h-[2px] opacity-80"
          style={{
            background:
              "linear-gradient(90deg, transparent, #9B5CFF, #38BDF8, transparent)",
          }}
        />

        <div className="flex flex-col items-center text-center mb-7">
          <VeyloLogo size="lg" />
          <h1 className="mt-6 text-xl font-semibold text-white tracking-tight">
            {isSetup ? "Configure sua Senha Mestra" : "Desbloqueie seu Cofre"}
          </h1>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed max-w-sm">
            {isSetup
              ? "Sua Senha Mestra deriva a chave AES-256 localmente no navegador. O servidor nunca tem acesso a ela."
              : `Olá, ${vaultStatus.config?.ownerName ?? "Lucas Andrade"}. Digite sua Senha Mestra para descriptografar suas credenciais localmente.`}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSetup && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Seu nome no cofre
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Ex.: Lucas Andrade"
                className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 focus:ring-2 focus:ring-[#9B5CFF]/20 transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Senha Mestra
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                placeholder={
                  isSetup
                    ? "Crie uma senha forte (mín. 8 caracteres)"
                    : "Digite sua Senha Mestra"
                }
                autoFocus
                className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 focus:ring-2 focus:ring-[#9B5CFF]/20 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                aria-label="Alternar visibilidade da senha"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {isSetup && masterPassword.length > 0 && (
              <div className="mt-2.5">
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((seg) => (
                    <div
                      key={seg}
                      className="h-1.5 rounded-full transition-all duration-300"
                      style={{
                        backgroundColor:
                          seg <= strength.segments
                            ? strength.color
                            : "rgba(255,255,255,0.08)",
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                  <span>
                    Força:{" "}
                    <strong className="text-slate-200">{strength.label}</strong>
                  </span>
                  <span className="font-mono">{strength.bits} bits</span>
                </div>
              </div>
            )}
          </div>

          {isSetup && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirmar Senha Mestra
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a Senha Mestra"
                    className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 focus:ring-2 focus:ring-[#9B5CFF]/20 transition"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 cursor-pointer hover:border-[#9B5CFF]/35 transition">
                <input
                  type="checkbox"
                  checked={includeDemoSeed}
                  onChange={(e) => setIncludeDemoSeed(e.target.checked)}
                  className="mt-0.5 accent-[#9B5CFF] rounded"
                />
                <div className="text-xs">
                  <span className="font-medium text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#9B5CFF]" />
                    Popular com credenciais de demonstração
                  </span>
                  <span className="text-slate-400 block mt-0.5">
                    Cria 8 credenciais fictícias (AWS, GitHub, Stripe com 2FA) já
                    criptografadas com sua chave para testar imediatamente.
                  </span>
                </div>
              </label>
            </>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full violet-btn rounded-xl py-3 text-sm font-semibold text-white flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isSetup
                  ? "Derivando chave AES-256..."
                  : "Verificando chave local..."}
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                {isSetup ? "Criar Cofre Inteligente" : "Desbloquear Cofre"}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9B5CFF]" />
            Zero-Knowledge E2E
          </span>
          <span className="font-mono text-slate-500">
            PBKDF2 · AES-256-GCM
          </span>
        </div>
      </motion.div>
    </div>
  );
}
