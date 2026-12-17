"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Loader2,
  User,
  ExternalLink,
  Smartphone,
  ArrowLeft,
} from "lucide-react";
import { VeyloLogo } from "./VeyloLogo";
import { evaluatePasswordStrength } from "@/lib/password";
import {
  firebaseVault,
  translateFirebaseError,
  type AuthenticatedVaultSession,
} from "@/lib/firebase-vault";

interface LockScreenProps {
  orgInitialized: boolean;
  needsFirebaseSetup?: boolean;
  onAuthenticated: (
    session: AuthenticatedVaultSession,
    options?: { loadDemoSeed?: boolean }
  ) => Promise<void>;
}

export function LockScreen({
  orgInitialized,
  needsFirebaseSetup,
  onAuthenticated,
}: LockScreenProps) {
  const [mode, setMode] = useState<"login" | "bootstrap">(
    orgInitialized ? "login" : "bootstrap"
  );
  const [name, setName] = useState("Lucas Andrade");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [includeDemoSeed, setIncludeDemoSeed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Step 2: 2FA OTP verification state
  const [pending2FASession, setPending2FASession] =
    useState<AuthenticatedVaultSession | null>(null);
  const [otpCode, setOtpCode] = useState("");

  const isBootstrap = mode === "bootstrap";
  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Informe seu e-mail e sua senha para continuar.");
      return;
    }

    if (isBootstrap) {
      if (!name.trim()) {
        setError("Informe o nome do administrador.");
        return;
      }
      if (password.length < 8) {
        setError("A senha deve ter pelo menos 8 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("As senhas não conferem.");
        return;
      }
    }

    setLoading(true);
    try {
      if (isBootstrap) {
        const session = await firebaseVault.bootstrapAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        await onAuthenticated(session, { loadDemoSeed: includeDemoSeed });
      } else {
        const result = await firebaseVault.loginMember({
          email: email.trim(),
          password,
        });
        if (result.status === "totp_required") {
          setPending2FASession(result.pendingSession);
          setOtpCode("");
          setLoading(false);
          return;
        }
        await onAuthenticated(result.session);
      }
    } catch (err) {
      setError(translateFirebaseError(err));
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending2FASession) return;
    setError(null);
    setLoading(true);
    try {
      const verifiedSession = await firebaseVault.verifyLoginTotp(
        pending2FASession,
        otpCode
      );
      await onAuthenticated(verifiedSession);
    } catch (err) {
      setError(translateFirebaseError(err));
      setLoading(false);
    }
  };

  const handleCancel2FA = async () => {
    await firebaseVault.logoutMember();
    setPending2FASession(null);
    setOtpCode("");
    setError(null);
  };

  if (pending2FASession) {
    return (
      <div className="min-h-screen veylo-ambient-bg flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-[440px] glass-panel rounded-[24px] p-7 sm:p-9 relative overflow-hidden"
        >
          <div
            className="absolute top-0 inset-x-0 h-[2px] opacity-80"
            style={{
              background:
                "linear-gradient(90deg, transparent, #9B5CFF, #38BDF8, transparent)",
            }}
          />

          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#9B5CFF]/20 border border-[#9B5CFF]/40 flex items-center justify-center mb-4">
              <Smartphone className="w-7 h-7 text-[#B57BFF]" />
            </div>
            <h1 className="text-xl font-semibold text-white tracking-tight">
              Verificação em 2 Fatores
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Olá,{" "}
              <strong className="text-slate-200">
                {pending2FASession.profile.name}
              </strong>
              . Digite o código de 6 dígitos do seu app autenticador.
            </p>
          </div>

          <form onSubmit={handleVerify2FA} className="space-y-4">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              maxLength={7}
              value={otpCode}
              onChange={(e) =>
                setOtpCode(e.target.value.replace(/[^\d\s]/g, ""))
              }
              placeholder="000 000"
              className="w-full rounded-xl bg-[#0D0F15]/90 border border-white/15 px-4 py-3.5 text-center font-mono text-2xl tracking-[0.35em] text-white placeholder:text-slate-600 focus:outline-none focus:border-[#9B5CFF] focus:ring-2 focus:ring-[#9B5CFF]/25"
            />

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
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validando código 2FA...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Verificar e Desbloquear
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCancel2FA}
              className="w-full py-2 text-xs text-slate-400 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para o login
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen veylo-ambient-bg flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-[468px] glass-panel rounded-[24px] p-7 sm:p-9 relative overflow-hidden"
      >
        <div
          className="absolute top-0 inset-x-0 h-[2px] opacity-80"
          style={{
            background:
              "linear-gradient(90deg, transparent, #9B5CFF, #38BDF8, transparent)",
          }}
        />

        <div className="flex flex-col items-center text-center mb-6">
          <VeyloLogo size="lg" />
          <h1 className="mt-6 text-xl font-semibold text-white tracking-tight">
            {isBootstrap
              ? "Criar Conta Administrador"
              : "Acesse seu Cofre Veylo"}
          </h1>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed max-w-sm">
            {isBootstrap
              ? "Configure o primeiro Administrador da organização. Depois, você poderá criar e remover acessos da equipe no painel."
              : "Entre com seu e-mail e senha individuais. Sua chave AES-256 é derivada localmente no navegador."}
          </p>
        </div>

        {needsFirebaseSetup && (
          <div className="mb-5 rounded-xl bg-amber-500/12 border border-amber-500/30 p-3.5 text-xs text-amber-100 space-y-1.5">
            <p className="font-semibold">
              Ative Authentication e Firestore no Firebase Console
            </p>
            <p className="text-amber-200/80">
              No projeto <strong>veylo-cofre-2026</strong>, habilite{" "}
              <strong>Authentication → E-mail/Senha</strong> e crie o banco{" "}
              <strong>Cloud Firestore</strong> para começar.
            </p>
            <a
              href="https://console.firebase.google.com/project/veylo-cofre-2026/overview"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-amber-200 underline hover:text-white"
            >
              Abrir Firebase Console
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isBootstrap && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome do Administrador
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Lucas Andrade"
                  className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 focus:ring-2 focus:ring-[#9B5CFF]/20 transition"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              E-mail corporativo
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@kairo.tech"
                autoFocus
                className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 focus:ring-2 focus:ring-[#9B5CFF]/20 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {isBootstrap ? "Senha Mestra do Admin" : "Sua Senha"}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isBootstrap
                    ? "Crie uma senha forte (mín. 8 caracteres)"
                    : "Digite sua senha de acesso"
                }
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

            {isBootstrap && password.length > 0 && (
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

          {isBootstrap && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirmar Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita sua senha"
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
                    Cria 8 credenciais fictícias já criptografadas (incluindo
                    AWS, GitHub e Stripe com 2FA).
                  </span>
                </div>
              </label>
            </>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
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
                {isBootstrap
                  ? "Criando Admin e chaves AES-256..."
                  : "Autenticando e derivando chave..."}
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                {isBootstrap ? "Criar Conta Administrador" : "Entrar no Cofre"}
              </>
            )}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode(isBootstrap ? "login" : "bootstrap");
            }}
            className="text-xs text-slate-400 hover:text-violet-300 transition cursor-pointer"
          >
            {isBootstrap
              ? "Já tem conta cadastrada? Entrar com e-mail e senha"
              : "Primeiro acesso da empresa? Configurar Administrador"}
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-slate-400">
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
