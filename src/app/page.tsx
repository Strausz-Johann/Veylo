"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { LockScreen } from "@/components/LockScreen";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { DashboardView } from "@/components/DashboardView";
import { CredentialsView } from "@/components/CredentialsView";
import { GeneratorView } from "@/components/GeneratorView";
import { SecurityMonitorView } from "@/components/SecurityMonitorView";
import { CredentialModal } from "@/components/CredentialModal";
import { SearchPalette } from "@/components/SearchPalette";
import { ToastBanner, type ToastMessage } from "@/components/ToastBanner";
import { decryptJson, encryptJson } from "@/lib/crypto";
import { DEMO_CREDENTIALS } from "@/lib/seed-data";
import { vaultStorage } from "@/lib/vault-storage";
import type {
  ActivityItem,
  CredentialPayload,
  DecryptedCredential,
  EncryptedCredentialRecord,
  NavSection,
  VaultScope,
  VaultStatusResponse,
} from "@/types/vault";

export default function HomePage() {
  const [vaultStatus, setVaultStatus] = useState<VaultStatusResponse | null>(
    null
  );
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [ownerName, setOwnerName] = useState("Lucas Andrade");
  const [autoLockMinutes, setAutoLockMinutes] = useState(10);

  const [credentials, setCredentials] = useState<DecryptedCredential[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCredential, setEditingCredential] =
    useState<DecryptedCredential | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [clipboardSecondsLeft, setClipboardSecondsLeft] = useState(0);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clipboardIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const lastCopiedRef = useRef<string | null>(null);

  const showToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      setToast({ id: Date.now(), text, type });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3200);
    },
    []
  );

  const fetchVaultStatus = useCallback(async () => {
    const data = await vaultStorage.getVaultStatus();
    setVaultStatus(data);
  }, []);

  useEffect(() => {
    fetchVaultStatus();
  }, [fetchVaultStatus]);

  const fetchActivities = useCallback(async () => {
    const list = await vaultStorage.listActivities();
    setActivities(list);
  }, []);

  const logActivity = useCallback(
    async (action: string, target: string, detail?: string) => {
      await vaultStorage.logActivity(action, target, detail);
      await fetchActivities();
    },
    [fetchActivities]
  );

  const loadAndDecryptCredentials = useCallback(async (key: CryptoKey) => {
    const records: EncryptedCredentialRecord[] =
      await vaultStorage.listCredentials();

    const decrypted: DecryptedCredential[] = [];
    for (const rec of records) {
      try {
        const payload = await decryptJson<CredentialPayload>(
          rec.ciphertext,
          rec.iv,
          key
        );
        decrypted.push({
          ...payload,
          id: rec.id,
          isFavorite: rec.isFavorite,
          vaultScope: rec.vaultScope === "equipe" ? "equipe" : "pessoal",
          createdAt: rec.createdAt,
          updatedAt: rec.updatedAt,
        });
      } catch (err) {
        console.error("Falha ao descriptografar registro:", rec.id, err);
      }
    }
    setCredentials(decrypted);
  }, []);

  const seedDemoCredentials = useCallback(
    async (key: CryptoKey) => {
      const encryptedItems = await Promise.all(
        DEMO_CREDENTIALS.map(async (item) => {
          const { ciphertext, iv } = await encryptJson(item.payload, key);
          return {
            ciphertext,
            iv,
            isFavorite: item.isFavorite,
            vaultScope: item.vaultScope,
          };
        })
      );

      await vaultStorage.bulkImportCredentials(encryptedItems);
      await loadAndDecryptCredentials(key);
      await logActivity(
        "Dados de demonstração importados",
        `${encryptedItems.length} credenciais`
      );
      showToast("8 credenciais de demonstração criptografadas e salvas.");
    },
    [loadAndDecryptCredentials, logActivity, showToast]
  );

  const handleUnlock = useCallback(
    async (params: {
      key: CryptoKey;
      ownerName: string;
      ownerEmail: string;
      autoLockMinutes: number;
      loadDemoSeed?: boolean;
    }) => {
      setVaultKey(params.key);
      setOwnerName(params.ownerName);
      setAutoLockMinutes(params.autoLockMinutes);
      await fetchVaultStatus();

      if (params.loadDemoSeed) {
        await seedDemoCredentials(params.key);
      } else {
        await loadAndDecryptCredentials(params.key);
      }
      await fetchActivities();
    },
    [
      fetchActivities,
      fetchVaultStatus,
      loadAndDecryptCredentials,
      seedDemoCredentials,
    ]
  );

  const handleLock = useCallback(
    (reason?: string) => {
      setVaultKey(null);
      setCredentials([]);
      setPaletteOpen(false);
      setModalOpen(false);
      setEditingCredential(null);
      setSearchQuery("");
      if (reason) {
        showToast(reason, "warning");
      }
    },
    [showToast]
  );

  // Auto-lock on inactivity
  useEffect(() => {
    if (!vaultKey) return;
    let timer: ReturnType<typeof setTimeout>;
    const timeoutMs = Math.max(1, autoLockMinutes) * 60 * 1000;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        handleLock("Cofre bloqueado automaticamente por inatividade.");
      }, timeoutMs);
    };

    const events = ["mousemove", "keydown", "mousedown", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [vaultKey, autoLockMinutes, handleLock]);

  // Global Ctrl+K shortcut
  useEffect(() => {
    if (!vaultKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [vaultKey]);

  const handleCopySecret = useCallback(
    async (value: string, label: string, target: string) => {
      try {
        await navigator.clipboard.writeText(value);
        lastCopiedRef.current = value;
        showToast(`${label} — ${target}`, "clipboard");
        logActivity(label, target);

        if (clipboardIntervalRef.current) {
          clearInterval(clipboardIntervalRef.current);
        }

        let seconds = 30;
        setClipboardSecondsLeft(seconds);
        clipboardIntervalRef.current = setInterval(async () => {
          seconds -= 1;
          setClipboardSecondsLeft(seconds);
          if (seconds <= 0) {
            if (clipboardIntervalRef.current) {
              clearInterval(clipboardIntervalRef.current);
            }
            try {
              const current = await navigator.clipboard.readText();
              if (current === lastCopiedRef.current) {
                await navigator.clipboard.writeText("");
              }
            } catch {
              // Fallback if clipboard read permission is restricted
              try {
                await navigator.clipboard.writeText("");
              } catch {
                // Ignore if document is not focused
              }
            }
            lastCopiedRef.current = null;
          }
        }, 1000);
      } catch {
        showToast("Não foi possível acessar a área de transferência.", "warning");
      }
    },
    [logActivity, showToast]
  );

  const handleSaveCredential = async (data: {
    id?: string;
    payload: CredentialPayload;
    isFavorite: boolean;
    vaultScope: VaultScope;
  }) => {
    if (!vaultKey) return;
    const { ciphertext, iv } = await encryptJson(data.payload, vaultKey);

    if (data.id) {
      await vaultStorage.updateCredential(data.id, {
        ciphertext,
        iv,
        isFavorite: data.isFavorite,
        vaultScope: data.vaultScope,
      });
      await loadAndDecryptCredentials(vaultKey);
      await logActivity("Credencial atualizada", data.payload.title);
      showToast(`"${data.payload.title}" atualizada e criptografada.`);
    } else {
      await vaultStorage.createCredential({
        ciphertext,
        iv,
        isFavorite: data.isFavorite,
        vaultScope: data.vaultScope,
      });
      await loadAndDecryptCredentials(vaultKey);
      await logActivity("Credencial criada", data.payload.title);
      showToast(`"${data.payload.title}" salva no cofre.`);
    }
  };

  const handleDeleteCredential = async (id: string, title: string) => {
    if (!vaultKey) return;
    await vaultStorage.deleteCredential(id);
    await loadAndDecryptCredentials(vaultKey);
    await logActivity("Credencial excluída", title);
    showToast(`"${title}" removida do cofre.`);
  };

  const handleToggleFavorite = async (cred: DecryptedCredential) => {
    if (!vaultKey) return;
    const nextFav = !cred.isFavorite;
    await vaultStorage.updateCredential(cred.id, { isFavorite: nextFav });
    setCredentials((prev) =>
      prev.map((c) => (c.id === cred.id ? { ...c, isFavorite: nextFav } : c))
    );
    showToast(
      nextFav
        ? `"${cred.title}" adicionada aos favoritos.`
        : `"${cred.title}" removida dos favoritos.`
    );
  };

  const filteredBySearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return credentials;
    return credentials.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        (c.url ?? "").toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [credentials, searchQuery]);

  if (!vaultStatus) {
    return (
      <div className="min-h-screen veylo-ambient-bg flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#9B5CFF]" />
          <span>Inicializando Veylo Cofre Inteligente...</span>
        </div>
      </div>
    );
  }

  if (!vaultKey) {
    return (
      <>
        <LockScreen vaultStatus={vaultStatus} onUnlock={handleUnlock} />
        <ToastBanner
          toast={toast}
          clipboardSecondsLeft={clipboardSecondsLeft}
        />
      </>
    );
  }

  const openNewModal = () => {
    setEditingCredential(null);
    setModalOpen(true);
  };

  const openEditModal = (cred: DecryptedCredential) => {
    setEditingCredential(cred);
    setModalOpen(true);
  };

  const effectiveSection: NavSection =
    searchQuery.trim() && activeSection === "overview" ? "all" : activeSection;

  return (
    <div className="min-h-screen veylo-ambient-bg p-3 sm:p-5">
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-5">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            setSearchQuery("");
          }}
          totalCredentials={credentials.length}
          ownerName={ownerName}
          onKairoClick={() =>
            showToast(
              "Ecossistema Kairo: configure a URL do seu Kairo Chamados para SSO direto.",
              "success"
            )
          }
        />

        <main className="flex-1 min-w-0 space-y-6 pb-8">
          <Topbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenPalette={() => setPaletteOpen(true)}
            onNewCredential={openNewModal}
            onLock={() => handleLock("Cofre bloqueado com segurança.")}
          />

          {effectiveSection === "overview" && (
            <DashboardView
              credentials={credentials}
              activities={activities}
              onCopySecret={handleCopySecret}
              onEditCredential={openEditModal}
              onNewCredential={openNewModal}
              onNavigate={setActiveSection}
              onLoadDemoSeed={() => vaultKey && seedDemoCredentials(vaultKey)}
            />
          )}

          {effectiveSection === "all" && (
            <CredentialsView
              title="Todas as Senhas"
              subtitle="Credenciais descriptografadas localmente na memória do navegador."
              credentials={filteredBySearch}
              searchQuery={searchQuery}
              onCopySecret={handleCopySecret}
              onEditCredential={openEditModal}
              onToggleFavorite={handleToggleFavorite}
              onNewCredential={openNewModal}
            />
          )}

          {effectiveSection === "favorites" && (
            <CredentialsView
              title="Favoritos"
              subtitle="Acesso rápido às credenciais mais críticas do seu dia a dia."
              credentials={filteredBySearch.filter((c) => c.isFavorite)}
              searchQuery={searchQuery}
              onCopySecret={handleCopySecret}
              onEditCredential={openEditModal}
              onToggleFavorite={handleToggleFavorite}
              onNewCredential={openNewModal}
            />
          )}

          {effectiveSection === "team" && (
            <CredentialsView
              title="Cofres da Equipe"
              subtitle="Credenciais compartilhadas do ecossistema Kairo & infraestrutura."
              credentials={filteredBySearch.filter(
                (c) => c.vaultScope === "equipe"
              )}
              searchQuery={searchQuery}
              onCopySecret={handleCopySecret}
              onEditCredential={openEditModal}
              onToggleFavorite={handleToggleFavorite}
              onNewCredential={openNewModal}
            />
          )}

          {effectiveSection === "generator" && (
            <GeneratorView onCopySecret={handleCopySecret} />
          )}

          {effectiveSection === "security" && (
            <SecurityMonitorView
              credentials={credentials}
              onEditCredential={openEditModal}
            />
          )}
        </main>
      </div>

      <CredentialModal
        isOpen={modalOpen}
        editing={editingCredential}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveCredential}
        onDelete={handleDeleteCredential}
      />

      <SearchPalette
        isOpen={paletteOpen}
        credentials={credentials}
        onClose={() => setPaletteOpen(false)}
        onCopySecret={handleCopySecret}
        onEditCredential={openEditModal}
      />

      <ToastBanner toast={toast} clipboardSecondsLeft={clipboardSecondsLeft} />
    </div>
  );
}
