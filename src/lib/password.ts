import type { DecryptedCredential } from "@/types/vault";

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous?: boolean;
}

export interface PasswordStrength {
  bits: number;
  score: number; // 0..100
  label: "Fraca" | "Média" | "Forte" | "Máxima";
  segments: number; // 1..6
  color: string;
}

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const NUMBERS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{}?";
const AMBIGUOUS = /[Il1O0]/g;

export function generatePassword(options: PasswordOptions): string {
  const filter = (s: string) =>
    options.excludeAmbiguous ? s.replace(AMBIGUOUS, "") : s;

  const sets: string[] = [];
  if (options.uppercase) sets.push(filter(UPPER));
  if (options.lowercase) sets.push(filter(LOWER));
  if (options.numbers) sets.push(filter(NUMBERS));
  if (options.symbols) sets.push(SYMBOLS);

  if (sets.length === 0) {
    sets.push(LOWER, NUMBERS);
  }

  const allChars = sets.join("");
  const length = Math.max(8, Math.min(64, options.length));
  const result: string[] = [];

  const randomIndex = (max: number) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  };

  // Ensure at least one character from each enabled set
  for (const set of sets) {
    if (result.length < length) {
      result.push(set[randomIndex(set.length)]);
    }
  }

  while (result.length < length) {
    result.push(allChars[randomIndex(allChars.length)]);
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result.join("");
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { bits: 0, score: 0, label: "Fraca", segments: 0, color: "#EF4444" };
  }

  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32;

  const bits = Math.round(password.length * Math.log2(Math.max(pool, 1)));

  if (bits < 45) {
    return {
      bits,
      score: Math.min(35, Math.round((bits / 45) * 35)),
      label: "Fraca",
      segments: 1,
      color: "#F87171",
    };
  }
  if (bits < 70) {
    return {
      bits,
      score: 55,
      label: "Média",
      segments: 3,
      color: "#F59E0B",
    };
  }
  if (bits < 100) {
    return {
      bits,
      score: 82,
      label: "Forte",
      segments: 4,
      color: "#9B5CFF",
    };
  }
  return {
    bits,
    score: 100,
    label: "Máxima",
    segments: 5,
    color: "#38BDF8",
  };
}

export interface VaultHealthReport {
  healthPercent: number;
  healthLabel: string;
  total: number;
  weakCount: number;
  reusedCount: number;
  oldCount: number;
  noTotpCount: number;
  weakIds: string[];
  reusedIds: string[];
  oldIds: string[];
}

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export function analyzeVaultHealth(
  credentials: DecryptedCredential[]
): VaultHealthReport {
  if (credentials.length === 0) {
    return {
      healthPercent: 100,
      healthLabel: "Cofre Pronto",
      total: 0,
      weakCount: 0,
      reusedCount: 0,
      oldCount: 0,
      noTotpCount: 0,
      weakIds: [],
      reusedIds: [],
      oldIds: [],
    };
  }

  const passwordUsage = new Map<string, string[]>();
  const weakIds: string[] = [];
  const oldIds: string[] = [];
  let noTotpCount = 0;

  const now = Date.now();

  for (const cred of credentials) {
    const strength = evaluatePasswordStrength(cred.password);
    if (strength.bits < 60) {
      weakIds.push(cred.id);
    }

    const updatedMs = new Date(
      cred.passwordUpdatedAt || cred.updatedAt
    ).getTime();
    if (!Number.isNaN(updatedMs) && now - updatedMs > NINETY_DAYS_MS) {
      oldIds.push(cred.id);
    }

    if (!cred.totpSecret?.trim()) {
      noTotpCount += 1;
    }

    const list = passwordUsage.get(cred.password) ?? [];
    list.push(cred.id);
    passwordUsage.set(cred.password, list);
  }

  const reusedIds: string[] = [];
  for (const ids of passwordUsage.values()) {
    if (ids.length > 1) {
      reusedIds.push(...ids);
    }
  }

  const total = credentials.length;
  const penalty =
    (weakIds.length / total) * 45 +
    (reusedIds.length / total) * 35 +
    (oldIds.length / total) * 20;

  const healthPercent = Math.max(12, Math.min(100, Math.round(100 - penalty)));

  let healthLabel = "Proteção Máxima";
  if (healthPercent < 60) healthLabel = "Atenção Necessária";
  else if (healthPercent < 85) healthLabel = "Boa Proteção";

  return {
    healthPercent,
    healthLabel,
    total,
    weakCount: weakIds.length,
    reusedCount: reusedIds.length,
    oldCount: oldIds.length,
    noTotpCount,
    weakIds,
    reusedIds,
    oldIds,
  };
}
