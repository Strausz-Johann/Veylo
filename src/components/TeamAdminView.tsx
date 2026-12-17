"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  UserPlus,
  Trash2,
  Shield,
  User,
  Copy,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Loader2,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import type { UserProfile, UserRole } from "@/types/vault";
import {
  firebaseVault,
  translateFirebaseError,
  type AuthenticatedVaultSession,
} from "@/lib/firebase-vault";
import { generatePassword } from "@/lib/password";

interface TeamAdminViewProps {
  session: AuthenticatedVaultSession;
  onNotify: (text: string, type?: "success" | "warning") => void;
}

export function TeamAdminView({ session, onNotify }: TeamAdminViewProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Create user form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [canAccessTeamVault, setCanAccessTeamVault] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBanner, setCreatedBanner] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await firebaseVault.listUsers();
      setUsers(list);
    } catch (err) {
      onNotify(translateFirebaseError(err), "warning");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    setPassword(
      generatePassword({
        length: 14,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: true,
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const regeneratePass = () => {
    setPassword(
      generatePassword({
        length: 14,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: true,
      })
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedBanner(null);

    if (!name.trim() || !email.trim() || password.length < 8) {
      setError("Informe nome, e-mail válido e senha com no mínimo 8 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      await firebaseVault.adminCreateUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        canAccessTeamVault,
        teamKey: session.teamKey,
        createdByUid: session.profile.uid,
      });

      setCreatedBanner({ email: email.trim(), password });
      onNotify(`Usuário "${name.trim()}" criado com sucesso!`);
      setName("");
      setEmail("");
      regeneratePass();
      await loadUsers();
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveUser = async (target: UserProfile) => {
    if (target.uid === session.profile.uid) return;
    try {
      await firebaseVault.adminRemoveUser(target);
      onNotify(`Acesso de "${target.name}" revogado imediatamente.`);
      await loadUsers();
    } catch (err) {
      onNotify(translateFirebaseError(err), "warning");
    }
  };

  const handleToggleRole = async (target: UserProfile) => {
    if (target.uid === session.profile.uid) return;
    const nextRole: UserRole = target.role === "admin" ? "member" : "admin";
    try {
      await firebaseVault.adminUpdateRole(target, nextRole);
      onNotify(
        `Papel de "${target.name}" alterado para ${
          nextRole === "admin" ? "Admin" : "Membro"
        }.`
      );
      await loadUsers();
    } catch (err) {
      onNotify(translateFirebaseError(err), "warning");
    }
  };

  const handleReset2FA = async (target: UserProfile) => {
    try {
      await firebaseVault.adminResetUserTotp(target);
      onNotify(`2FA de "${target.name}" redefinido com sucesso.`);
      await loadUsers();
    } catch (err) {
      onNotify(translateFirebaseError(err), "warning");
    }
  };

  const copyCredentials = async (text: string) => {
    await navigator.clipboard.writeText(text);
    onNotify("Credenciais de acesso copiadas para enviar ao usuário.");
  };

  const activeUsers = users.filter((u) => u.status === "active");
  const removedUsers = users.filter((u) => u.status !== "active");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white tracking-tight">
          Gestão de Equipe (Admin)
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Crie acessos individuais com criptografia Zero-Knowledge ou revogue
          usuários instantaneamente.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Create User Form */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="xl:col-span-5 glass-card rounded-[22px] p-6"
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-[#9B5CFF]/20 border border-[#9B5CFF]/35 flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-[#B57BFF]" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-white">
                Criar Novo Usuário
              </h2>
              <p className="text-xs text-slate-400">
                Gera login individual e envelope seguro da equipe
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateUser} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome completo
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Mariana Silva"
                className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                E-mail de login
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mariana@kairo.tech"
                className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/70"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Senha de acesso
                </label>
                <button
                  type="button"
                  onClick={regeneratePass}
                  className="text-[11px] text-violet-300 hover:text-violet-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Gerar nova
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-[#0D0F15]/80 border border-white/10 pl-10 pr-3.5 py-2.5 font-mono text-xs text-white focus:outline-none focus:border-[#9B5CFF]/70"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Papel
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl bg-[#0D0F15] border border-white/10 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#9B5CFF]/70"
                >
                  <option value="member">Membro</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <label className="flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/[0.08] px-3 py-2.5 mt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={role === "admin" || canAccessTeamVault}
                  disabled={role === "admin"}
                  onChange={(e) => setCanAccessTeamVault(e.target.checked)}
                  className="accent-[#9B5CFF]"
                />
                <span className="text-xs text-slate-200">Cofre Equipe</span>
              </label>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {createdBanner && (
              <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/30 p-3.5 text-xs text-emerald-100 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Acesso criado! Envie ao usuário:
                </p>
                <p className="font-mono text-[11px] text-emerald-200/90 break-all">
                  E-mail: {createdBanner.email} | Senha: {createdBanner.password}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    copyCredentials(
                      `Acesso Veylo (https://veylo-cofre-2026.web.app)\nE-mail: ${createdBanner.email}\nSenha: ${createdBanner.password}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 font-medium cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copiar convite
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full violet-btn rounded-xl py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Criando credencial...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Criar Acesso do Usuário
                </>
              )}
            </button>
          </form>
        </motion.section>

        {/* Active Users List */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="xl:col-span-7 glass-card rounded-[22px] p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-white">
              Usuários Ativos ({activeUsers.length})
            </h2>
            <button
              type="button"
              onClick={loadUsers}
              className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Atualizar
            </button>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#9B5CFF]" />
              Carregando equipe...
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeUsers.map((user) => {
                const isSelf = user.uid === session.profile.uid;
                return (
                  <div
                    key={user.uid}
                    className="glass-subcard rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#9B5CFF]/70 to-[#38BDF8]/70 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {user.name
                          .split(" ")
                          .slice(0, 2)
                          .map((n) => n[0]?.toUpperCase())
                          .join("")}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-white truncate">
                            {user.name}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                              user.role === "admin"
                                ? "bg-[#9B5CFF]/25 text-violet-200 border border-[#9B5CFF]/40"
                                : "bg-white/[0.07] text-slate-300"
                            }`}
                          >
                            {user.role === "admin" ? (
                              <>
                                <Shield className="w-2.5 h-2.5" />
                                Admin
                              </>
                            ) : (
                              <>
                                <User className="w-2.5 h-2.5" />
                                Membro
                              </>
                            )}
                          </span>
                          {user.totpEnabled && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              2FA
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[10px] text-emerald-300 font-medium">
                              (Você)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    {!isSelf && (
                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {user.totpEnabled && (
                          <button
                            type="button"
                            onClick={() => handleReset2FA(user)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/12 hover:bg-amber-500/22 border border-amber-500/30 text-xs font-medium text-amber-200 transition cursor-pointer"
                          >
                            Resetar 2FA
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleRole(user)}
                          className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-slate-200 transition cursor-pointer"
                        >
                          {user.role === "admin"
                            ? "Tornar Membro"
                            : "Promover Admin"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveUser(user)}
                          title="Revogar e remover acesso"
                          className="px-3 py-1.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-xs font-medium text-rose-300 inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remover
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {removedUsers.length > 0 && (
            <div className="pt-4 border-t border-white/[0.07] space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Acessos Revogados ({removedUsers.length})
              </h3>
              {removedUsers.map((user) => (
                <div
                  key={user.uid}
                  className="rounded-xl bg-white/[0.02] border border-white/[0.05] px-3.5 py-2.5 flex items-center justify-between text-xs text-slate-500"
                >
                  <span className="truncate">
                    {user.name} ({user.email})
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-400/80 shrink-0">
                    <XCircle className="w-3.5 h-3.5" />
                    Revogado
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
