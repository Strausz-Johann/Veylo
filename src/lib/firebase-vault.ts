import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, getSecondaryAuth } from "./firebase";
import {
  createVerifier,
  decryptJson,
  deriveVaultKey,
  encryptJson,
  generateSaltBase64,
  generateTeamKey,
  PBKDF2_ITERATIONS,
  unwrapTeamKey,
  verifyVaultKey,
  wrapTeamKey,
} from "./crypto";
import { verifyTotpCode } from "./totp";
import type {
  ActivityItem,
  CredentialPayload,
  DecryptedCredential,
  UserProfile,
  UserRole,
  VaultScope,
} from "@/types/vault";

export interface AuthenticatedVaultSession {
  profile: UserProfile;
  personalKey: CryptoKey;
  teamKey: CryptoKey | null;
}

export type LoginResult =
  | { status: "authenticated"; session: AuthenticatedVaultSession }
  | { status: "totp_required"; pendingSession: AuthenticatedVaultSession };

export function translateFirebaseError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail ou senha incorretos.";
    case "auth/email-already-in-use":
      return "Este e-mail já está cadastrado no Veylo.";
    case "auth/weak-password":
      return "A senha deve ter pelo menos 6 caracteres (recomendamos 8+).";
    case "auth/invalid-email":
      return "Informe um endereço de e-mail válido.";
    case "auth/operation-not-allowed":
      return "Ative o provedor E-mail/Senha em Firebase Console → Authentication → Sign-in method.";
    case "permission-denied":
      return "Permissão negada no Firestore. Verifique se sua conta está ativa e se as regras foram publicadas.";
    case "unavailable":
      return "Não foi possível conectar ao Cloud Firestore. Verifique se o banco foi ativado no Firebase Console.";
    default:
      return err instanceof Error
        ? err.message
        : "Erro inesperado ao comunicar com o Firebase.";
  }
}

export const firebaseVault = {
  async checkOrgInitialized(): Promise<{
    initialized: boolean;
    needsFirebaseSetup?: boolean;
  }> {
    try {
      const db = getFirebaseDb();
      const orgSnap = await getDoc(doc(db, "meta", "org"));
      return { initialized: orgSnap.exists() };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (
        msg.includes("Cloud Firestore API") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("offline")
      ) {
        return { initialized: false, needsFirebaseSetup: true };
      }
      return { initialized: false };
    }
  },

  async bootstrapAdmin(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthenticatedVaultSession> {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();

    const cred = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const uid = cred.user.uid;

    const salt = generateSaltBase64(16);
    const personalKey = await deriveVaultKey(
      input.password,
      salt,
      PBKDF2_ITERATIONS
    );
    const { verifierCiphertext, verifierIv } = await createVerifier(personalKey);
    const teamKey = await generateTeamKey();
    const { wrappedTeamKey, wrappedTeamKeyIv } = await wrapTeamKey(
      teamKey,
      personalKey
    );

    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid,
      name: input.name.trim() || "Administrador",
      email: input.email.trim().toLowerCase(),
      role: "admin",
      status: "active",
      canAccessTeamVault: true,
      salt,
      iterations: PBKDF2_ITERATIONS,
      verifierCiphertext,
      verifierIv,
      wrappedTeamKey,
      wrappedTeamKeyIv,
      autoLockMinutes: 10,
      createdAt: now,
      createdBy: uid,
    };

    await setDoc(doc(db, "users", uid), profile);
    await setDoc(doc(db, "meta", "org"), {
      orgName: "Veylo · Ecossistema Kairo",
      adminUid: uid,
      createdAt: now,
    });

    await this.logActivity(
      "Organização inicializada",
      profile.name,
      "Primeiro Administrador criado"
    );

    return { profile, personalKey, teamKey };
  },

  async loginMember(input: {
    email: string;
    password: string;
  }): Promise<LoginResult> {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();

    const cred = await signInWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const uid = cred.user.uid;

    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      await signOut(auth);
      throw new Error(
        "Perfil de acesso não encontrado. Peça ao administrador para cadastrar sua conta."
      );
    }

    const profile = snap.data() as UserProfile;
    if (profile.status !== "active") {
      await signOut(auth);
      throw new Error("Seu acesso foi revogado pelo administrador.");
    }

    const personalKey = await deriveVaultKey(
      input.password,
      profile.salt,
      profile.iterations || PBKDF2_ITERATIONS
    );

    const verified = await verifyVaultKey(
      personalKey,
      profile.verifierCiphertext,
      profile.verifierIv
    );
    if (!verified) {
      await signOut(auth);
      throw new Error("Falha ao validar chave criptográfica local.");
    }

    let teamKey: CryptoKey | null = null;
    if (
      profile.canAccessTeamVault &&
      profile.wrappedTeamKey &&
      profile.wrappedTeamKeyIv
    ) {
      try {
        teamKey = await unwrapTeamKey(
          profile.wrappedTeamKey,
          profile.wrappedTeamKeyIv,
          personalKey
        );
      } catch (err) {
        console.error("Falha ao abrir chave do cofre da equipe:", err);
      }
    }

    const session: AuthenticatedVaultSession = {
      profile,
      personalKey,
      teamKey,
    };

    if (
      profile.totpEnabled &&
      profile.encryptedLoginTotpSecret &&
      profile.encryptedLoginTotpIv
    ) {
      return { status: "totp_required", pendingSession: session };
    }

    return { status: "authenticated", session };
  },

  async verifyLoginTotp(
    pendingSession: AuthenticatedVaultSession,
    code: string
  ): Promise<AuthenticatedVaultSession> {
    const { profile, personalKey } = pendingSession;
    if (!profile.encryptedLoginTotpSecret || !profile.encryptedLoginTotpIv) {
      throw new Error("Configuração 2FA não encontrada para esta conta.");
    }

    const { secret } = await decryptJson<{ secret: string }>(
      profile.encryptedLoginTotpSecret,
      profile.encryptedLoginTotpIv,
      personalKey
    );

    const valid = await verifyTotpCode(secret, code, 1);
    if (!valid) {
      throw new Error("Código 2FA inválido ou expirado. Tente novamente.");
    }

    await this.logActivity("Login verificado com 2FA", profile.name);
    return pendingSession;
  },

  async enableAccountTotp(
    session: AuthenticatedVaultSession,
    secret: string
  ): Promise<UserProfile> {
    const db = getFirebaseDb();
    const { ciphertext, iv } = await encryptJson({ secret }, session.personalKey);
    const patch = {
      totpEnabled: true,
      encryptedLoginTotpSecret: ciphertext,
      encryptedLoginTotpIv: iv,
    };
    await updateDoc(doc(db, "users", session.profile.uid), patch);
    await this.logActivity("2FA ativado na conta", session.profile.name);
    return { ...session.profile, ...patch };
  },

  async disableAccountTotp(
    session: AuthenticatedVaultSession
  ): Promise<UserProfile> {
    const db = getFirebaseDb();
    const patch = {
      totpEnabled: false,
      encryptedLoginTotpSecret: null,
      encryptedLoginTotpIv: null,
    };
    await updateDoc(doc(db, "users", session.profile.uid), patch);
    await this.logActivity("2FA desativado na conta", session.profile.name);
    return { ...session.profile, ...patch };
  },

  async adminResetUserTotp(target: UserProfile): Promise<void> {
    const db = getFirebaseDb();
    await updateDoc(doc(db, "users", target.uid), {
      totpEnabled: false,
      encryptedLoginTotpSecret: null,
      encryptedLoginTotpIv: null,
    });
    await this.logActivity("2FA redefinido pelo Admin", target.name);
  },

  async logoutMember(): Promise<void> {
    try {
      await signOut(getFirebaseAuth());
    } catch {
      // ignore
    }
  },

  async listUsers(): Promise<UserProfile[]> {
    const db = getFirebaseDb();
    const snap = await getDocs(collection(db, "users"));
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async adminCreateUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    canAccessTeamVault: boolean;
    teamKey: CryptoKey | null;
    createdByUid: string;
  }): Promise<UserProfile> {
    const db = getFirebaseDb();
    const secondaryAuth = getSecondaryAuth();

    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim(),
      input.password
    );
    const newUid = cred.user.uid;
    await signOut(secondaryAuth);

    const salt = generateSaltBase64(16);
    const newUserPersonalKey = await deriveVaultKey(
      input.password,
      salt,
      PBKDF2_ITERATIONS
    );
    const { verifierCiphertext, verifierIv } =
      await createVerifier(newUserPersonalKey);

    let wrappedTeamKey: string | null = null;
    let wrappedTeamKeyIv: string | null = null;

    if ((input.canAccessTeamVault || input.role === "admin") && input.teamKey) {
      const wrapped = await wrapTeamKey(input.teamKey, newUserPersonalKey);
      wrappedTeamKey = wrapped.wrappedTeamKey;
      wrappedTeamKeyIv = wrapped.wrappedTeamKeyIv;
    }

    const profile: UserProfile = {
      uid: newUid,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      status: "active",
      canAccessTeamVault: input.canAccessTeamVault || input.role === "admin",
      salt,
      iterations: PBKDF2_ITERATIONS,
      verifierCiphertext,
      verifierIv,
      wrappedTeamKey,
      wrappedTeamKeyIv,
      autoLockMinutes: 10,
      createdAt: new Date().toISOString(),
      createdBy: input.createdByUid,
    };

    await setDoc(doc(db, "users", newUid), profile);
    await this.logActivity(
      "Usuário criado pelo Admin",
      `${profile.name} (${profile.email})`
    );
    return profile;
  },

  async adminRemoveUser(target: UserProfile): Promise<void> {
    const db = getFirebaseDb();
    await updateDoc(doc(db, "users", target.uid), {
      status: "removed",
      canAccessTeamVault: false,
      wrappedTeamKey: null,
      wrappedTeamKeyIv: null,
    });
    await this.logActivity(
      "Acesso revogado pelo Admin",
      `${target.name} (${target.email})`
    );
  },

  async adminUpdateRole(target: UserProfile, role: UserRole): Promise<void> {
    const db = getFirebaseDb();
    await updateDoc(doc(db, "users", target.uid), { role });
    await this.logActivity(
      `Papel alterado para ${role === "admin" ? "Admin" : "Membro"}`,
      target.name
    );
  },

  async loadAllCredentials(
    session: AuthenticatedVaultSession
  ): Promise<DecryptedCredential[]> {
    const db = getFirebaseDb();
    const results: DecryptedCredential[] = [];

    // 1. Personal credentials
    const personalSnap = await getDocs(
      collection(db, "users", session.profile.uid, "credentials")
    );
    for (const d of personalSnap.docs) {
      const data = d.data();
      try {
        const payload = await decryptJson<CredentialPayload>(
          data.ciphertext,
          data.iv,
          session.personalKey
        );
        results.push({
          ...payload,
          id: `p:${d.id}`,
          isFavorite: Boolean(data.isFavorite),
          vaultScope: "pessoal",
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        });
      } catch (err) {
        console.error("Falha ao descriptografar credencial pessoal:", d.id, err);
      }
    }

    // 2. Team credentials (if authorized & teamKey present)
    if (session.teamKey && session.profile.canAccessTeamVault) {
      const teamSnap = await getDocs(collection(db, "team_credentials"));
      for (const d of teamSnap.docs) {
        const data = d.data();
        try {
          const payload = await decryptJson<CredentialPayload>(
            data.ciphertext,
            data.iv,
            session.teamKey
          );
          results.push({
            ...payload,
            id: `t:${d.id}`,
            isFavorite: Boolean(data.isFavorite),
            vaultScope: "equipe",
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          });
        } catch (err) {
          console.error(
            "Falha ao descriptografar credencial da equipe:",
            d.id,
            err
          );
        }
      }
    }

    return results.sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) {
        return Number(b.isFavorite) - Number(a.isFavorite);
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  },

  async saveCredential(
    session: AuthenticatedVaultSession,
    input: {
      id?: string;
      payload: CredentialPayload;
      isFavorite: boolean;
      vaultScope: VaultScope;
    }
  ): Promise<void> {
    const db = getFirebaseDb();
    const now = new Date().toISOString();

    const targetScope: VaultScope =
      input.vaultScope === "equipe" && session.teamKey ? "equipe" : "pessoal";
    const encryptionKey =
      targetScope === "equipe" && session.teamKey
        ? session.teamKey
        : session.personalKey;

    const { ciphertext, iv } = await encryptJson(input.payload, encryptionKey);

    if (input.id) {
      const [prefix, rawId] = input.id.split(":");
      const previousScope: VaultScope = prefix === "t" ? "equipe" : "pessoal";

      if (previousScope === targetScope && rawId) {
        const ref =
          targetScope === "equipe"
            ? doc(db, "team_credentials", rawId)
            : doc(db, "users", session.profile.uid, "credentials", rawId);
        await updateDoc(ref, {
          ciphertext,
          iv,
          isFavorite: input.isFavorite,
          updatedAt: now,
        });
        return;
      }

      // Scope changed: delete old and create in new collection
      if (rawId) {
        const oldRef =
          previousScope === "equipe"
            ? doc(db, "team_credentials", rawId)
            : doc(db, "users", session.profile.uid, "credentials", rawId);
        await deleteDoc(oldRef);
      }
    }

    const col =
      targetScope === "equipe"
        ? collection(db, "team_credentials")
        : collection(db, "users", session.profile.uid, "credentials");

    await addDoc(col, {
      ciphertext,
      iv,
      isFavorite: input.isFavorite,
      createdBy: session.profile.uid,
      createdAt: now,
      updatedAt: now,
    });
  },

  async toggleFavorite(
    session: AuthenticatedVaultSession,
    id: string,
    isFavorite: boolean
  ): Promise<void> {
    const db = getFirebaseDb();
    const [prefix, rawId] = id.split(":");
    if (!rawId) return;
    const ref =
      prefix === "t"
        ? doc(db, "team_credentials", rawId)
        : doc(db, "users", session.profile.uid, "credentials", rawId);
    await updateDoc(ref, { isFavorite, updatedAt: new Date().toISOString() });
  },

  async deleteCredential(
    session: AuthenticatedVaultSession,
    id: string
  ): Promise<void> {
    const db = getFirebaseDb();
    const [prefix, rawId] = id.split(":");
    if (!rawId) return;
    const ref =
      prefix === "t"
        ? doc(db, "team_credentials", rawId)
        : doc(db, "users", session.profile.uid, "credentials", rawId);
    await deleteDoc(ref);
  },

  async listActivities(): Promise<ActivityItem[]> {
    const db = getFirebaseDb();
    const q = query(
      collection(db, "activity"),
      orderBy("createdAt", "desc"),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        action: String(data.action ?? ""),
        target: String(data.target ?? ""),
        detail: data.detail ? String(data.detail) : null,
        createdAt: String(data.createdAt ?? new Date().toISOString()),
      };
    });
  },

  async logActivity(
    action: string,
    target: string,
    detail?: string
  ): Promise<void> {
    try {
      const db = getFirebaseDb();
      await addDoc(collection(db, "activity"), {
        action,
        target,
        detail: detail ?? null,
        createdAt: new Date().toISOString(),
      });
    } catch {
      // non-blocking
    }
  },
};
