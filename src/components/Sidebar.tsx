"use client";

import React from "react";
import {
  Home,
  KeyRound,
  Star,
  Users,
  Sparkles,
  ShieldCheck,
  UserCog,
  ExternalLink,
  ChevronsUpDown,
} from "lucide-react";
import { KairoIcon, VeyloLogo } from "./VeyloLogo";
import type { NavSection, UserRole } from "@/types/vault";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  totalCredentials: number;
  ownerName: string;
  userRole: UserRole;
  totpEnabled: boolean;
  onOpen2FA: () => void;
  onKairoClick: () => void;
}

const BASE_NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}[] = [
  { id: "overview", label: "Visão Geral", icon: Home },
  { id: "all", label: "Todas as Senhas", icon: KeyRound },
  { id: "favorites", label: "Favoritos", icon: Star },
  { id: "team", label: "Cofres da Equipe", icon: Users },
  { id: "generator", label: "Gerador", icon: Sparkles },
  { id: "security", label: "Monitor de Segurança", icon: ShieldCheck },
  {
    id: "admin",
    label: "Gestão de Equipe",
    icon: UserCog,
    adminOnly: true,
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  totalCredentials,
  ownerName,
  userRole,
  totpEnabled,
  onOpen2FA,
  onKairoClick,
}: SidebarProps) {
  const initials = ownerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const visibleNavItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || userRole === "admin"
  );

  return (
    <aside className="w-full lg:w-[268px] shrink-0 glass-panel rounded-[22px] p-5 flex flex-col justify-between lg:min-h-[calc(100vh-40px)]">
      <div>
        <div className="px-1 pt-1 pb-6">
          <VeyloLogo size="md" />
        </div>

        <nav className="space-y-1.5" aria-label="Navegação principal">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-white/[0.08] text-white border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                    : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3.5px] rounded-r-full"
                    style={{
                      background:
                        "linear-gradient(180deg, #B57BFF 0%, #7C3AED 100%)",
                      boxShadow: "0 0 12px rgba(155,92,255,0.8)",
                    }}
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      isActive ? "text-[#B57BFF]" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === "all" && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/[0.08] text-slate-300 font-mono">
                    {totalCredentials}
                  </span>
                )}
                {item.id === "admin" && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#9B5CFF]/25 text-violet-200 border border-[#9B5CFF]/40">
                    Admin
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-8 pt-4 space-y-3 border-t border-white/[0.06]">
        {/* Ecosystem switcher chip */}
        <button
          type="button"
          onClick={onKairoClick}
          className="w-full flex items-center justify-between gap-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] px-3 py-2.5 transition group cursor-pointer"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <KairoIcon size={28} />
            <span className="text-[13px] font-medium text-slate-200 truncate">
              Ir para Kairo Chamados
            </span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white shrink-0 transition" />
        </button>

        {/* User profile + 2FA button */}
        <button
          type="button"
          onClick={onOpen2FA}
          title="Configurar Autenticação em 2 Fatores (2FA)"
          className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/[0.05] transition cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#9B5CFF] to-[#38BDF8] flex items-center justify-center text-xs font-bold text-white shadow-inner">
                {initials || "LA"}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#151824]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium text-slate-100 truncate">
                {ownerName}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] text-slate-500 truncate">
                  {userRole === "admin" ? "Admin" : "Membro"}
                </span>
                <span
                  className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md ${
                    totpEnabled
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {totpEnabled ? "2FA Ativo" : "Ativar 2FA"}
                </span>
              </div>
            </div>
          </div>
          <ChevronsUpDown className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      </div>
    </aside>
  );
}
