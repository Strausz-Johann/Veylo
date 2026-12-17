export type VaultCategory =
  | "infra"
  | "dev"
  | "financeiro"
  | "equipe"
  | "pessoal"
  | "api";

export type VaultScope = "pessoal" | "equipe";

export type UserRole = "admin" | "member";

export type NavSection =
  | "overview"
  | "all"
  | "favorites"
  | "team"
  | "generator"
  | "security"
  | "admin";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  status: "active" | "removed";
  canAccessTeamVault: boolean;
  salt: string;
  iterations: number;
  verifierCiphertext: string;
  verifierIv: string;
  wrappedTeamKey?: string | null;
  wrappedTeamKeyIv?: string | null;
  totpEnabled?: boolean;
  encryptedLoginTotpSecret?: string | null;
  encryptedLoginTotpIv?: string | null;
  autoLockMinutes?: number;
  createdAt: string;
  createdBy?: string;
}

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
