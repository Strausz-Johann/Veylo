"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import {
  X,
  ShieldCheck,
  Smartphone,
  Copy,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldOff,
} from "lucide-react";
import {
  buildOtpAuthUri,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";
import {
  firebaseVault,
  translateFirebaseError,
  type AuthenticatedVaultSession,
} from "@/lib/firebase-vault";
import type { UserProfile } from "@/types/vault";

interface Account2FAModalProps {
  isOpen: boolean;
  session: AuthenticatedVaultSession;
  onClose: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
  onNotify: (text: string, type?: "success" | "warning") => void;
}

export function Account2FAModal({
  isOpen,
  session,
  onClose,
  onProfileUpdated,
  onNotify,
}: Account2FAModalProps) {
  const [secret, setSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEnabled = Boolean(session.profile.totpEnabled);

  useEffect(() => {
    if (!isOpen) return;
    setCode("");
    setError(null);

    if (!isEnabled) {
      const nextSecret = generateTotpSecret(32);
      setSecret(nextSecret);
      const uri = buildOtpAuthUri(session.profile.email, nextSecret, "Veylo");
      QRCode.toDataURL(uri, {
        width: 210,
        margin: 2,
        color: {
          dark: "#0D0F15",
          light: "#FFFFFF",
        },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    }
  }, [isOpen, isEnabled, session.profile.email]);

  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleaned = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setError("Digite o código de 6 dígitos exibido no seu aplicativo 2FA.");
      return;
    }

    setLoading(true);
    try {
      const valid = await verifyTotpCode(secret, cleaned, 1);
      if (!valid) {
        setError("Código inválido. Verifique a hora do celular e tente novamente.");
        setLoading(false);
        return;
      }

      const updatedProfile = await firebaseVault.enableAccountTotp(
        session,
        secret
      );
      onProfileUpdated(updatedProfile);
      onNotify("Autenticação de dois fatores (2FA) ativada na sua conta!");
      onClose();
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    setError(null);
    try {
      const updatedProfile = await firebaseVault.disableAccountTotp(session);
      onProfileUpdated(updatedProfile);
      onNotify("2FA desativado na sua conta.", "warning");
      onClose();
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const copySecret = async () => {
    await navigator.clipboard.writeText(secret);
    onNotify("Chave secreta 2FA copiada.");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-[460px] glass-panel rounded-[24px] p-6 sm:p-7"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#9B5CFF]/20 border border-[#9B5CFF]/35 flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-[#B57BFF]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Autenticação em 2 Fatores (2FA)
                  </h2>
                  <p className="text-xs text-slate-400">
                    {session.profile.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isEnabled ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/30 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-100 space-y-1">
                    <p className="font-semibold text-sm">
                      2FA ativo na sua conta
                    </p>
                    <p className="text-emerald-200/80 leading-relaxed">
                      Sempre que você fizer login no Veylo, será solicitado o
                      código de 6 dígitos do seu aplicativo autenticador (Google
                      Authenticator, Authy ou Microsoft Authenticator).
                    </p>
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleDisable}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldOff className="w-3.5 h-3.5" />
                    )}
                    Desativar 2FA
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnable} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  1. Escaneie o QR Code abaixo no{" "}
                  <strong>Google Authenticator</strong>, <strong>Authy</strong>{" "}
                  ou <strong>Microsoft Authenticator</strong> (gerado 100%
                  localmente no seu navegador):
                </p>

                <div className="flex flex-col items-center gap-3">
                  {qrDataUrl && (
                    <div className="p-3 rounded-2xl bg-white shadow-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrDataUrl}
                        alt="QR Code 2FA Veylo"
                        className="w-[180px] h-[180px]"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={copySecret}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] font-mono text-[11px] text-slate-300 cursor-pointer"
                  >
                    <span>{secret.slice(0, 16)}…</span>
                    <Copy className="w-3.5 h-3.5 text-[#B57BFF]" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    2. Digite o código de 6 dígitos gerado no app:
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={7}
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/[^\d\s]/g, ""))
                    }
                    placeholder="000 000"
                    className="w-full rounded-xl bg-[#0D0F15]/90 border border-white/15 px-4 py-3 text-center font-mono text-xl tracking-[0.35em] text-white placeholder:text-slate-600 focus:outline-none focus:border-[#9B5CFF]"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full violet-btn rounded-xl py-3 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  Confirmar e Ativar 2FA
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
