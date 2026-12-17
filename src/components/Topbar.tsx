"use client";

import React from "react";
import { Lock, Plus, Search } from "lucide-react";

interface TopbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenPalette: () => void;
  onNewCredential: () => void;
  onLock: () => void;
}

export function Topbar({
  searchQuery,
  onSearchChange,
  onOpenPalette,
  onNewCredential,
  onLock,
}: TopbarProps) {
  return (
    <header className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      {/* Global search input + Ctrl+K shortcut */}
      <div className="relative flex-1 max-w-[440px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar senhas, servidores, chaves API..."
          className="w-full h-11 rounded-2xl bg-[#161926]/85 border border-white/[0.08] pl-11 pr-20 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#9B5CFF]/60 focus:ring-2 focus:ring-[#9B5CFF]/15 transition"
        />
        <button
          type="button"
          onClick={onOpenPalette}
          title="Abrir busca rápida (Ctrl+K)"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 cursor-pointer"
        >
          <kbd className="px-1.5 py-0.5 text-[11px] font-medium text-slate-400 bg-white/[0.06] border border-white/[0.09] rounded-md">
            Ctrl
          </kbd>
          <kbd className="px-1.5 py-0.5 text-[11px] font-medium text-slate-400 bg-white/[0.06] border border-white/[0.09] rounded-md">
            K
          </kbd>
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2.5 justify-end">
        <button
          type="button"
          onClick={onNewCredential}
          className="violet-btn h-11 px-5 rounded-2xl text-sm font-semibold text-white inline-flex items-center gap-2 transition active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nova Senha</span>
        </button>

        <button
          type="button"
          onClick={onLock}
          className="h-11 px-4 rounded-2xl bg-[#161926]/85 hover:bg-white/[0.08] border border-white/[0.09] text-sm font-medium text-slate-200 inline-flex items-center gap-2 transition active:scale-[0.98] cursor-pointer"
        >
          <Lock className="w-4 h-4 text-slate-400" />
          <span>Bloquear</span>
        </button>
      </div>
    </header>
  );
}
