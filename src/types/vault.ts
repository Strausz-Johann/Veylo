export type VaultCategory =
  | "infra"
  | "dev"
  | "financeiro"
  | "equipe"
  | "pessoal"
  | "api";

export type VaultScope = "pessoal" | "equipe";

export type NavSection =
  | "overview"
  | "all"
  | "favorites"
  | "team"
  | "generator"
  | "security";

export interface CredentialPayload {
  title: string;
  username: string;
  password: string;
  url?: string;
  category: VaultCategory;
  totpSecret?: string;
  notes?: string;
  passwordUpdatedAt: string;
}

export interface DecryptedCredential extends CredentialPayload {
  id: string;
  isFavorite: boolean;
  vaultScope: VaultScope;
  createdAt: string;
  updatedAt: string;
}

export interface EncryptedCredentialRecord {
  id: string;
  ciphertext: string;
  iv: string;
  isFavorite: boolean;
  vaultScope: VaultScope;
  createdAt: string;
  updatedAt: string;
}

export interface VaultStatusResponse {
  initialized: boolean;
  config?: {
    salt: string;
    iterations: number;
    verifierCiphertext: string;
    verifierIv: string;
    ownerName: string;
    ownerEmail: string;
    autoLockMinutes: number;
  };
}

export interface ActivityItem {
  id: string;
  action: string;
  target: string;
  detail?: string | null;
  createdAt: string;
}
