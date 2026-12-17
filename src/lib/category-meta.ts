import {
  Cloud,
  GitBranch,
  CreditCard,
  Users,
  Globe,
  KeyRound,
} from "lucide-react";
import type { VaultCategory } from "@/types/vault";

export const CATEGORY_META: Record<
  VaultCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }
> = {
  infra: {
    label: "Infraestrutura",
    icon: Cloud,
    accent: "text-sky-300",
  },
  dev: {
    label: "Desenvolvimento",
    icon: GitBranch,
    accent: "text-violet-300",
  },
  financeiro: {
    label: "Financeiro",
    icon: CreditCard,
    accent: "text-emerald-300",
  },
  equipe: {
    label: "Equipe",
    icon: Users,
    accent: "text-indigo-300",
  },
  api: {
    label: "Chaves & API",
    icon: KeyRound,
    accent: "text-amber-300",
  },
  pessoal: {
    label: "Pessoal",
    icon: Globe,
    accent: "text-slate-300",
  },
};

export function formatRelativeTimePtBr(isoDate: string): string {
  const date = new Date(isoDate).getTime();
  if (Number.isNaN(date)) return "agora";
  const diffSec = Math.max(0, Math.floor((Date.now() - date) / 1000));
  if (diffSec < 60) return "agora mesmo";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays} d`;
}
