/**
 * RFC 6238 TOTP (Time-based One-Time Password) implementation using Web Crypto API.
 * Supports standard Base32 secrets (6 digits, 30s period, HMAC-SHA1).
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function cleanBase32(secret: string): string {
  return secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
}

export function isValidTotpSecret(secret: string): boolean {
  const cleaned = cleanBase32(secret);
  return cleaned.length >= 8;
}

function base32ToBytes(base32: string): Uint8Array<ArrayBuffer> {
  const cleaned = cleanBase32(base32);
  let bits = "";
  for (const char of cleaned) {
    const val = BASE32_ALPHABET.indexOf(char);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, "0");
  }

  const byteCount = Math.floor(bits.length / 8);
  const buffer = new ArrayBuffer(byteCount);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < byteCount; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

export function getTotpRemainingSeconds(period = 30, nowMs = Date.now()): number {
  const epochSeconds = Math.floor(nowMs / 1000);
  return period - (epochSeconds % period);
}

export async function generateTotpCode(
  secret: string,
  period = 30,
  digits = 6,
  nowMs = Date.now()
): Promise<string> {
  const keyBytes = base32ToBytes(secret);
  if (keyBytes.length === 0) {
    return "000000";
  }

  const counter = Math.floor(nowMs / 1000 / period);
  const counterBuffer = new ArrayBuffer(8);
  const view = new DataView(counterBuffer);
  // Big-endian 64-bit integer
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign("HMAC", cryptoKey, counterBuffer);
  const hmac = new Uint8Array(signature);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** digits;
  return otp.toString().padStart(digits, "0");
}

export function formatTotpCode(code: string): string {
  if (code.length === 6) {
    return `${code.slice(0, 3)} ${code.slice(3)}`;
  }
  return code;
}

export function generateTotpSecret(length = 32): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let secret = "";
  for (let i = 0; i < length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  }
  return secret;
}

export function buildOtpAuthUri(
  accountLabel: string,
  secret: string,
  issuer = "Veylo"
): string {
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  const encodedIssuer = encodeURIComponent(issuer);
  const cleaned = cleanBase32(secret);
  return `otpauth://totp/${label}?secret=${cleaned}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function verifyTotpCode(
  secret: string,
  inputCode: string,
  window = 1,
  period = 30
): Promise<boolean> {
  const normalized = inputCode.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(normalized)) return false;

  const now = Date.now();
  for (let offset = -window; offset <= window; offset++) {
    const candidate = await generateTotpCode(
      secret,
      period,
      6,
      now + offset * period * 1000
    );
    if (candidate === normalized) {
      return true;
    }
  }
  return false;
}
