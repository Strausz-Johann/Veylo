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
import { TeamAdminView } from "@/components/TeamAdminView";
import { Account2FAModal } from "@/components/Account2FAModal";
import { CredentialModal } from "@/components/CredentialModal";
import { SearchPalette } from "@/components/SearchPalette";
import { ToastBanner, type ToastMessage } from "@/components/ToastBanner";
import { DEMO_CREDENTIALS } from "@/lib/seed-data";
import {
  firebaseVault,
  type AuthenticatedVaultSession,
} from "@/lib/firebase-vault";
import type {
  ActivityItem,
  CredentialPayload,
  DecryptedCredential,
  NavSection,
  VaultScope,
} from "@/types/vault";

export default function HomePage() {
  const [bootState, setBootState] = useState<{
    checked: boolean;
    orgInitialized: boolean;
    needsFirebaseSetup?: boolean;
  }>({ checked: false, orgInitialized: false });

  const [session, setSession] = useState<AuthenticatedVaultSession | null>(
    null
  );

  const [credentials, setCredentials] = useState<DecryptedCredential[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCredential, setEditingCredential] =
    useState<DecryptedCredential | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [twoFAModalOpen, setTwoFAModalOpen] = useState(false);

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
      toastTimerRef.current = setTimeout(() => setToast(null), 3500);
    },
    []
  );

  const checkOrg = useCallback(async () => {
    const res = await firebaseVault.checkOrgInitialized();
    setBootState({
      checked: true,
      orgInitialized: res.initialized,
      needsFirebaseSetup: res.needsFirebaseSetup,
    });
  }, []);

  useEffect(() => {
    checkOrg();
  }, [checkOrg]);

  const fetchActivities = useCallback(async () => {
    try {
      const list = await firebaseVault.listActivities();
      setActivities(list);
    } catch {
      // ignore
    }
  }, []);

  const logActivity = useCallback(
    async (action: string, target: string, detail?: string) => {
      await firebaseVault.logActivity(action, target, detail);
      await fetchActivities();
    },
    [fetchActivities]
  );

  const refreshCredentials = useCallback(
    async (activeSession: AuthenticatedVaultSession) => {
      const decrypted = await firebaseVault.loadAllCredentials(activeSession);
      setCredentials(decrypted);
    },
    []
  );

  const seedDemoCredentials = useCallback(
    async (activeSession: AuthenticatedVaultSession) => {
      for (const item of DEMO_CREDENTIALS) {
        await firebaseVault.saveCredential(activeSession, {
          payload: item.payload,
          isFavorite: item.isFavorite,
          vaultScope: item.vaultScope,
        });
      }
      await refreshCredentials(activeSession);
      await logActivity(
        "Dados de demonstração importados",
        `${DEMO_CREDENTIALS.length} credenciais`
      );
      showToast("8 credenciais de demonstração criptografadas e salvas.");
    },
    [logActivity, refreshCredentials, showToast]
  );

  const handleAuthenticated = useCallback(
    async (
      newSession: AuthenticatedVaultSession,
      options?: { loadDemoSeed?: boolean }
    ) => {
      setSession(newSession);
      setBootState({ checked: true, orgInitialized: true });
      if (options?.loadDemoSeed) {
        await seedDemoCredentials(newSession);
      } else {
        await refreshCredentials(newSession);
      }
      await fetchActivities();
    },
    [fetchActivities, refreshCredentials, seedDemoCredentials]
  );

  const handleLock = useCallback(
    async (reason?: string) => {
      await firebaseVault.logoutMember();
      setSession(null);
      setCredentials([]);
      setActivities([]);
      setActiveSection("overview");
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
    if (!session) return;
    let timer: ReturnType<typeof setTimeout>;
    const minutes = session.profile.autoLockMinutes ?? 10;
    const timeoutMs = Math.max(1, minutes) * 60 * 1000;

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
  }, [session, handleLock]);

  // Global Ctrl+K shortcut
  useEffect(() => {
    if (!session) return;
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
  }, [session]);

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
              try {
                await navigator.clipboard.writeText("");
              } catch {
                // ignore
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
    if (!session) return;
    await firebaseVault.saveCredential(session, data);
    await refreshCredentials(session);
    await logActivity(
      data.id ? "Credencial atualizada" : "Credencial criada",
      data.payload.title
    );
    showToast(
      data.id
        ? `"${data.payload.title}" atualizada e criptografada.`
        : `"${data.payload.title}" salva no cofre.`
    );
  };

  const handleDeleteCredential = async (id: string, title: string) => {
    if (!session) return;
    await firebaseVault.deleteCredential(session, id);
    await refreshCredentials(session);
    await logActivity("Credencial excluída", title);
    showToast(`"${title}" removida do cofre.`);
  };

  const handleToggleFavorite = async (cred: DecryptedCredential) => {
    if (!session) return;
    const nextFav = !cred.isFavorite;
    await firebaseVault.toggleFavorite(session, cred.id, nextFav);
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

  if (!bootState.checked) {
    return (
      <div className="min-h-screen veylo-ambient-bg flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#9B5CFF]" />
          <span>Conectando ao Veylo Cofre Inteligente...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <LockScreen
          orgInitialized={bootState.orgInitialized}
          needsFirebaseSetup={bootState.needsFirebaseSetup}
          onAuthenticated={handleAuthenticated}
        />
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
          ownerName={session.profile.name}
          userRole={session.profile.role}
          totpEnabled={Boolean(session.profile.totpEnabled)}
          onOpen2FA={() => setTwoFAModalOpen(true)}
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
            onLock={() => handleLock("Cofre bloqueado e sessão encerrada.")}
          />

          {effectiveSection === "overview" && (
            <DashboardView
              credentials={credentials}
              activities={activities}
              onCopySecret={handleCopySecret}
              onEditCredential={openEditModal}
              onNewCredential={openNewModal}
              onNavigate={setActiveSection}
              onLoadDemoSeed={() => seedDemoCredentials(session)}
            />
          )}

          {effectiveSection === "all" && (
            <CredentialsView
              title="Todas as Senhas"
              subtitle="Credenciais pessoais e da equipe descriptografadas localmente no navegador."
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
              subtitle={
                session.profile.canAccessTeamVault
                  ? "Credenciais compartilhadas do ecossistema Kairo & infraestrutura."
                  : "Seu perfil não possui permissão para o Cofre da Equipe. Solicite ao Administrador."
              }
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

          {effectiveSection === "admin" && session.profile.role === "admin" && (
            <TeamAdminView session={session} onNotify={showToast} />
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

      <Account2FAModal
        isOpen={twoFAModalOpen}
        session={session}
        onClose={() => setTwoFAModalOpen(false)}
        onProfileUpdated={(updatedProfile) =>
          setSession((prev) =>
            prev ? { ...prev, profile: updatedProfile } : null
          )
        }
        onNotify={showToast}
      />

      <ToastBanner toast={toast} clipboardSecondsLeft={clipboardSecondsLeft} />
    </div>
  );
}
