import type { CredentialPayload, VaultScope } from "@/types/vault";

export interface DemoSeedItem {
  payload: CredentialPayload;
  isFavorite: boolean;
  vaultScope: VaultScope;
}

const daysAgoIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_CREDENTIALS: DemoSeedItem[] = [
  {
    isFavorite: true,
    vaultScope: "equipe",
    payload: {
      title: "AWS Produção",
      username: "infra@kairo.tech",
      password: "xK9#mP2$vL8@qR4!nT7",
      url: "https://console.aws.amazon.com",
      category: "infra",
      totpSecret: "JBSWY3DPEHPK3PXP",
      notes: "Conta raiz de produção — região us-east-1. Exige 2FA obrigatório.",
      passwordUpdatedAt: daysAgoIso(12),
    },
  },
  {
    isFavorite: true,
    vaultScope: "equipe",
    payload: {
      title: "GitHub Enterprise",
      username: "dev@kairo.tech",
      password: "G7$vN2!kP9@mW4#xZ6q",
      url: "https://github.com/kairo-tech",
      category: "dev",
      totpSecret: "KRSXG5CTMVRXEZLU",
      notes: "Organização principal dos repositórios Kairo e Veylo.",
      passwordUpdatedAt: daysAgoIso(18),
    },
  },
  {
    isFavorite: true,
    vaultScope: "equipe",
    payload: {
      title: "Stripe Painel",
      username: "financeiro@kairo.tech",
      password: "S4!pR9#cM2@tV8$yB5w",
      url: "https://dashboard.stripe.com",
      category: "financeiro",
      totpSecret: "MZXW6YTBOI5W433U",
      notes: "Gateway de faturamento recorrente e webhooks de assinatura.",
      passwordUpdatedAt: daysAgoIso(25),
    },
  },
  {
    isFavorite: false,
    vaultScope: "equipe",
    payload: {
      title: "Cloudflare DNS & WAF",
      username: "ops@kairo.tech",
      password: "C9@hT3!wQ7#rL5$nM2v",
      url: "https://dash.cloudflare.com",
      category: "infra",
      totpSecret: "NBSWY3DPO5XXE3DE",
      notes: "Domínios kairo.tech e veylo.app com proteção Zero Trust.",
      passwordUpdatedAt: daysAgoIso(40),
    },
  },
  {
    isFavorite: false,
    vaultScope: "equipe",
    payload: {
      title: "Supabase Produção",
      username: "db-admin@kairo.tech",
      password: "Kairo@2024",
      url: "https://supabase.com/dashboard",
      category: "api",
      notes: "Senha antiga — recomendada rotação imediata no Monitor de Segurança.",
      passwordUpdatedAt: daysAgoIso(145),
    },
  },
  {
    isFavorite: false,
    vaultScope: "pessoal",
    payload: {
      title: "Google Workspace",
      username: "lucas@kairo.tech",
      password: "L8#dF4!zX9@bV2$mK6p",
      url: "https://admin.google.com",
      category: "pessoal",
      totpSecret: "GEZDGNBVGY3TQOJQ",
      notes: "Acesso administrativo de e-mail e SSO da equipe.",
      passwordUpdatedAt: daysAgoIso(108),
    },
  },
  {
    isFavorite: false,
    vaultScope: "equipe",
    payload: {
      title: "Kairo Chamados Admin",
      username: "lucas@kairo.tech",
      password: "P5$mK8!vN3@qW7#xR9t",
      url: "https://app.kairo.tech",
      category: "equipe",
      totpSecret: "ONXW2ZJAMRQXIYJ2",
      notes: "Painel principal do sistema de chamados Kairo.",
      passwordUpdatedAt: daysAgoIso(7),
    },
  },
  {
    isFavorite: false,
    vaultScope: "pessoal",
    payload: {
      title: "Vercel Deploy",
      username: "lucas@kairo.tech",
      password: "V3!cN8@pK2#wM6$xT4z",
      url: "https://vercel.com/dashboard",
      category: "dev",
      notes: "Pipelines de produção e preview deployments.",
      passwordUpdatedAt: daysAgoIso(112),
    },
  },
];
