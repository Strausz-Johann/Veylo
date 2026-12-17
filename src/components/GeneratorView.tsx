"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Copy, RefreshCw, ShieldCheck, History } from "lucide-react";
import {
  evaluatePasswordStrength,
  generatePassword,
  type PasswordOptions,
} from "@/lib/password";

interface GeneratorViewProps {
  onCopySecret: (value: string, label: string, target: string) => void;
}

export function GeneratorView({ onCopySecret }: GeneratorViewProps) {
  const [options, setOptions] = useState<PasswordOptions>({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: false,
  });

  const [password, setPassword] = useState("");
  const [history, setHistory] = useState<string[]>([]);

  const regenerate = (opts: PasswordOptions = options) => {
    const next = generatePassword(opts);
    setPassword(next);
    setHistory((prev) => [next, ...prev.filter((p) => p !== next)].slice(0, 6));
  };

  useEffect(() => {
    regenerate(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateOption = <K extends keyof PasswordOptions>(
    key: K,
    value: PasswordOptions[K]
  ) => {
    const next = { ...options, [key]: value };
    setOptions(next);
    regenerate(next);
  };

  const strength = evaluatePasswordStrength(password);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white tracking-tight">
          Gerador de Senhas
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Geração criptograficamente segura via{" "}
          <span className="font-mono text-slate-300">
            crypto.getRandomValues()
          </span>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-8 glass-card rounded-[22px] p-6 space-y-6"
        >
          {/* Generated output */}
          <div className="glass-subcard rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="font-mono text-lg sm:text-xl text-white tracking-wider break-all select-all">
              {password}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onCopySecret(
                    password,
                    "Senha gerada copiada",
                    "Gerador Veylo"
                  )
                }
                className="violet-btn px-4 py-2.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                Copiar
              </button>
              <button
                type="button"
                onClick={() => regenerate()}
                className="p-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-slate-200 transition cursor-pointer"
                title="Gerar outra senha"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Strength meter */}
          <div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((seg) => (
                <div
                  key={seg}
                  className="h-2 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor:
                      seg <= strength.segments
                        ? strength.color
                        : "rgba(255,255,255,0.08)",
                  }}
                />
              ))}
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#9B5CFF]" />
                Classificação:{" "}
                <strong className="text-white">{strength.label}</strong>
              </span>
              <span className="font-mono text-slate-300">
                Entropia: {strength.bits} bits
              </span>
            </div>
          </div>

          {/* Length slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <label className="text-slate-300 font-medium">
                Comprimento da senha
              </label>
              <span className="font-mono text-base font-semibold text-white px-2.5 py-0.5 rounded-lg bg-white/[0.06]">
                {options.length}
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={48}
              value={options.length}
              onChange={(e) => updateOption("length", Number(e.target.value))}
              className="w-full accent-[#9B5CFF] cursor-pointer"
            />
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { key: "uppercase", label: "Letras Maiúsculas (A–Z)" },
                { key: "lowercase", label: "Letras Minúsculas (a–z)" },
                { key: "numbers", label: "Números (0–9)" },
                { key: "symbols", label: "Símbolos (!@#$%^&*)" },
                {
                  key: "excludeAmbiguous",
                  label: "Evitar ambíguos (I, l, 1, O, 0)",
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.07] px-4 py-3 cursor-pointer hover:border-[#9B5CFF]/35 transition"
              >
                <span className="text-xs sm:text-sm text-slate-200">
                  {opt.label}
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(options[opt.key])}
                  onChange={(e) => updateOption(opt.key, e.target.checked)}
                  className="w-4 h-4 accent-[#9B5CFF] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </motion.div>

        {/* Session history */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-4 glass-card rounded-[22px] p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-[#9B5CFF]" />
            <h2 className="text-sm font-semibold text-white">
              Geradas nesta sessão
            </h2>
          </div>

          <div className="space-y-2.5">
            {history.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="glass-subcard rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="font-mono text-xs text-slate-300 truncate">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onCopySecret(item, "Senha do histórico copiada", "Gerador")
                  }
                  className="text-slate-400 hover:text-white transition shrink-0 cursor-pointer"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
