"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  Star,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import type {
  CredentialPayload,
  DecryptedCredential,
  VaultCategory,
  VaultScope,
} from "@/types/vault";
import { CATEGORY_META } from "@/lib/category-meta";
import { evaluatePasswordStrength, generatePassword } from "@/lib/password";
import { isValidTotpSecret } from "@/lib/totp";

interface CredentialModalProps {
  isOpen: boolean;
  editing: DecryptedCredential | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    payload: CredentialPayload;
    isFavorite: boolean;
    vaultScope: VaultScope;
  }) => Promise<void>;
  onDelete?: (id: string, title: string) => Promise<void>;
}

export function CredentialModal({
  isOpen,
  editing,
  onClose,
  onSave,
  onDelete,
}: CredentialModalProps) {
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<VaultCategory>("infra");
  const [vaultScope, setVaultScope] = useState<VaultScope>("pessoal");
  const [totpSecret, setTotpSecret] = useState("");
  const [notes, setNotes] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setShowPassword(false);

    if (editing) {
      setTitle(editing.title);
      setUsername(editing.username);
      setPassword(editing.password);
      setUrl(editing.url ?? "");
      setCategory(editing.category);
      setVaultScope(editing.vaultScope);
      setTotpSecret(editing.totpSecret ?? "");
      setNotes(editing.notes ?? "");
      setIsFavorite(editing.isFavorite);
    } else {
      setTitle("");
      setUsername("");
      setPassword(
        generatePassword({
          length: 18,
          uppercase: true,
          lowercase: true,
          numbers: true,
          symbols: true,
        })
      );
      setUrl("");
      setCategory("infra");
      setVaultScope("pessoal");
      setTotpSecret("");
      setNotes("");
      setIsFavorite(false);
    }
  }, [isOpen, editing]);

  const strength = evaluatePasswordStrength(password);

  const handleGenerateInline = () => {
    setPassword(
      generatePassword({
        length: 18,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      })
    );
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !username.trim() || !password) {
      setError("Preencha título, usuário/e-mail e senha.");
      return;
    }

    if (totpSecret.trim() && !isValidTotpSecret(totpSecret)) {
      setError("Segredo TOTP inválido. Informe uma chave Base32 (mín. 8 chars).");
      return;
    }

    setSaving(true);
    try {
      const passwordChanged = !editing || editing.password !== password;
      await onSave({
        id: editing?.id,
        isFavorite,
        vaultScope,
        payload: {
          title: title.trim(),
          username: username.trim(),
          password,
          url: url.trim() || undefined,
          category,
          totpSecret: totpSecret.trim() || undefined,
          notes: notes.trim() || undefined,
          passwordUpdatedAt: passwordChanged
            ? new Date().toISOString()
            : editing.passwordUpdatedAt,
        },
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao salvar credencial."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || !onDelete) return;
    setSaving(true);
    try {
      await onDelete(editing.id, editing.title);
      onClose();
    } finally {
      setSaving(false);
    }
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
            className="relative w-full max-w-[540px] glass-panel rounded-[24px] p-6 sm:p-7 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {editing ? "Editar Credencial" : "Nova Senha no Cofre"}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9B5CFF]" />
                  Criptografada em AES-256-GCM antes de sair do navegador
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Título *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: AWS Produção, Stripe Painel..."
                    className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as VaultCategory)
                    }
                    className="w-full rounded-xl bg-[#0D0F15] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#9B5CFF]/70"
                  >
                    {(Object.keys(CATEGORY_META) as VaultCategory[]).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_META[cat].label}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Cofre
                  </label>
                  <select
                    value={vaultScope}
                    onChange={(e) =>
                      setVaultScope(e.target.value as VaultScope)
                    }
                    className="w-full rounded-xl bg-[#0D0F15] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#9B5CFF]/70"
                  >
                    <option value="pessoal">Cofre Pessoal</option>
                    <option value="equipe">Cofre da Equipe</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Usuário ou E-mail *
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="infra@kairo.tech"
                  className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Senha *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateInline}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-300 hover:text-violet-200 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Gerar senha forte
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-3.5 pr-10 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-[#9B5CFF]/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Força:{" "}
                    <strong style={{ color: strength.color }}>
                      {strength.label}
                    </strong>
                  </span>
                  <span className="font-mono">{strength.bits} bits</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Segredo 2FA TOTP (opcional)
                  </label>
                  <input
                    type="text"
                    value={totpSecret}
                    onChange={(e) => setTotpSecret(e.target.value)}
                    placeholder="Ex.: JBSWY3DPEHPK3PXP"
                    className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    URL (opcional)
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://console.aws.amazon.com"
                    className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Notas criptografadas (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Chaves de recuperação, observações de acesso..."
                  className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70 resize-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="accent-[#9B5CFF] rounded"
                />
                <Star className="w-3.5 h-3.5 text-amber-400" />
                Fixar em Favoritos e Acesso Rápido
              </label>

              {error && (
                <p className="text-xs text-rose-300 bg-rose-500/12 border border-rose-500/30 rounded-xl px-3.5 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] gap-3">
                {editing && onDelete ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-slate-300 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="violet-btn px-5 py-2.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {editing ? "Salvar alterações" : "Criptografar e Salvar"}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
