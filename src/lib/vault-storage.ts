import type {
  ActivityItem,
  EncryptedCredentialRecord,
  VaultScope,
  VaultStatusResponse,
} from "@/types/vault";

const USE_LOCAL_STORAGE =
  process.env.NEXT_PUBLIC_STORAGE_MODE === "local";

const LS_VAULT_KEY = "veylo_vault_config_v1";
const LS_CREDS_KEY = "veylo_encrypted_credentials_v1";
const LS_ACTIVITY_KEY = "veylo_activity_log_v1";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const vaultStorage = {
  async getVaultStatus(): Promise<VaultStatusResponse> {
    if (USE_LOCAL_STORAGE) {
      const config = readJson<VaultStatusResponse["config"] | null>(
        LS_VAULT_KEY,
        null
      );
      return config ? { initialized: true, config } : { initialized: false };
    }

    const res = await fetch("/api/vault", { cache: "no-store" });
    if (!res.ok) throw new Error("Falha ao consultar status do cofre.");
    return (await res.json()) as VaultStatusResponse;
  },

  async initVault(payload: {
    salt: string;
    iterations: number;
    verifierCiphertext: string;
    verifierIv: string;
    ownerName: string;
    ownerEmail: string;
    autoLockMinutes: number;
  }): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      writeJson(LS_VAULT_KEY, payload);
      await this.logActivity(
        "Cofre criado",
        "Veylo Cofre Inteligente",
        "Criptografia zero-knowledge AES-256-GCM inicializada"
      );
      return;
    }

    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Falha ao inicializar o cofre.");
    }
  },

  async listCredentials(): Promise<EncryptedCredentialRecord[]> {
    if (USE_LOCAL_STORAGE) {
      const list = readJson<EncryptedCredentialRecord[]>(LS_CREDS_KEY, []);
      return list.sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return Number(b.isFavorite) - Number(a.isFavorite);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    }

    const res = await fetch("/api/credentials", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.credentials ?? []) as EncryptedCredentialRecord[];
  },

  async createCredential(input: {
    ciphertext: string;
    iv: string;
    isFavorite: boolean;
    vaultScope: VaultScope;
  }): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      const now = new Date().toISOString();
      const list = readJson<EncryptedCredentialRecord[]>(LS_CREDS_KEY, []);
      list.unshift({
        id: makeId(),
        ciphertext: input.ciphertext,
        iv: input.iv,
        isFavorite: input.isFavorite,
        vaultScope: input.vaultScope,
        createdAt: now,
        updatedAt: now,
      });
      writeJson(LS_CREDS_KEY, list);
      return;
    }

    const res = await fetch("/api/credentials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("Falha ao salvar credencial.");
  },

  async bulkImportCredentials(
    items: {
      ciphertext: string;
      iv: string;
      isFavorite: boolean;
      vaultScope: VaultScope;
    }[]
  ): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      const now = new Date().toISOString();
      const list = readJson<EncryptedCredentialRecord[]>(LS_CREDS_KEY, []);
      const created: EncryptedCredentialRecord[] = items.map((item) => ({
        id: makeId(),
        ciphertext: item.ciphertext,
        iv: item.iv,
        isFavorite: item.isFavorite,
        vaultScope: item.vaultScope,
        createdAt: now,
        updatedAt: now,
      }));
      writeJson(LS_CREDS_KEY, [...created, ...list]);
      return;
    }

    const res = await fetch("/api/credentials", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    if (!res.ok) throw new Error("Falha ao importar credenciais.");
  },

  async updateCredential(
    id: string,
    patch: {
      ciphertext?: string;
      iv?: string;
      isFavorite?: boolean;
      vaultScope?: VaultScope;
    }
  ): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      const now = new Date().toISOString();
      const list = readJson<EncryptedCredentialRecord[]>(LS_CREDS_KEY, []);
      const updated = list.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: now } : item
      );
      writeJson(LS_CREDS_KEY, updated);
      return;
    }

    const res = await fetch(`/api/credentials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Falha ao atualizar credencial.");
  },

  async deleteCredential(id: string): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      const list = readJson<EncryptedCredentialRecord[]>(LS_CREDS_KEY, []);
      writeJson(
        LS_CREDS_KEY,
        list.filter((item) => item.id !== id)
      );
      return;
    }

    const res = await fetch(`/api/credentials/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Falha ao excluir credencial.");
  },

  async listActivities(): Promise<ActivityItem[]> {
    if (USE_LOCAL_STORAGE) {
      return readJson<ActivityItem[]>(LS_ACTIVITY_KEY, []).slice(0, 25);
    }

    const res = await fetch("/api/activity", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.activities ?? []) as ActivityItem[];
  },

  async logActivity(
    action: string,
    target: string,
    detail?: string
  ): Promise<void> {
    if (USE_LOCAL_STORAGE) {
      const list = readJson<ActivityItem[]>(LS_ACTIVITY_KEY, []);
      list.unshift({
        id: makeId(),
        action,
        target,
        detail: detail ?? null,
        createdAt: new Date().toISOString(),
      });
      writeJson(LS_ACTIVITY_KEY, list.slice(0, 30));
      return;
    }

    try {
      await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, target, detail }),
      });
    } catch {
      // Non-blocking audit log
    }
  },
};
