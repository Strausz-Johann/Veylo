/**
 * Veylo Zero-Knowledge Client-Side Cryptography
 * Uses native Web Crypto API:
 * - PBKDF2 (HMAC-SHA256, 310,000 iterations) for Master Password -> AES-256-GCM key derivation
 * - AES-256-GCM with random 96-bit IV per record for authenticated encryption
 *
 * The Master Password and derived CryptoKey NEVER leave the browser.
 */

export const PBKDF2_ITERATIONS = 310_000;
const VERIFIER_PLAINTEXT = "VEYLO_VAULT_VERIFIER_V1";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSaltBase64(byteLength = 16): string {
  const salt = new Uint8Array(byteLength);
  crypto.getRandomValues(salt);
  return toBase64(salt);
}

export async function deriveVaultKey(
  masterPassword: string,
  saltBase64: string,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(masterPassword),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  const saltBytes = fromBase64(saltBase64);

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptJson<T>(
  data: T,
  key: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = new Uint8Array(new ArrayBuffer(12));
  crypto.getRandomValues(iv);

  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  return {
    ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    iv: toBase64(iv),
  };
}

export async function decryptJson<T>(
  ciphertextBase64: string,
  ivBase64: string,
  key: CryptoKey
): Promise<T> {
  const iv = fromBase64(ivBase64);
  const ciphertext = fromBase64(ciphertextBase64);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  const decoded = new TextDecoder().decode(decryptedBuffer);
  return JSON.parse(decoded) as T;
}

export async function createVerifier(
  key: CryptoKey
): Promise<{ verifierCiphertext: string; verifierIv: string }> {
  const { ciphertext, iv } = await encryptJson(
    { check: VERIFIER_PLAINTEXT },
    key
  );
  return {
    verifierCiphertext: ciphertext,
    verifierIv: iv,
  };
}

export async function verifyVaultKey(
  key: CryptoKey,
  verifierCiphertext: string,
  verifierIv: string
): Promise<boolean> {
  try {
    const result = await decryptJson<{ check: string }>(
      verifierCiphertext,
      verifierIv,
      key
    );
    return result.check === VERIFIER_PLAINTEXT;
  } catch {
    return false;
  }
}

export async function generateTeamKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function wrapTeamKey(
  teamKey: CryptoKey,
  personalKey: CryptoKey
): Promise<{ wrappedTeamKey: string; wrappedTeamKeyIv: string }> {
  const rawBytes = new Uint8Array(await crypto.subtle.exportKey("raw", teamKey));
  const { ciphertext, iv } = await encryptJson(
    { raw: toBase64(rawBytes) },
    personalKey
  );
  return {
    wrappedTeamKey: ciphertext,
    wrappedTeamKeyIv: iv,
  };
}

export async function unwrapTeamKey(
  wrappedTeamKey: string,
  wrappedTeamKeyIv: string,
  personalKey: CryptoKey
): Promise<CryptoKey> {
  const { raw } = await decryptJson<{ raw: string }>(
    wrappedTeamKey,
    wrappedTeamKeyIv,
    personalKey
  );
  const keyBytes = fromBase64(raw);
  return crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}
