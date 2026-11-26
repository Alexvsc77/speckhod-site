import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";

function receiptKey(): Buffer {
  const value = process.env.ORDER_RECEIPT_SECRET_HEX;
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error(
      "ORDER_RECEIPT_SECRET_HEX must contain 32 bytes in hexadecimal",
    );
  }
  return Buffer.from(value, "hex");
}

export const trackingTokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function makeTrackingToken(): string {
  return randomBytes(32).toString("base64url");
}

export function tokenHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function requestFingerprint(context: string, value: string): string {
  return createHmac("sha256", receiptKey())
    .update(context)
    .update("\0")
    .update(value)
    .digest("hex");
}

export function seal(value: unknown, purpose: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", receiptKey(), iv);
  cipher.setAAD(Buffer.from(purpose));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
    "base64url",
  );
}

export function unseal(value: string, purpose: string): unknown {
  const packed = Buffer.from(value, "base64url");
  if (packed.length < 29) throw new Error("Invalid sealed value");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    receiptKey(),
    packed.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(purpose));
  cipher.setAuthTag(packed.subarray(12, 28));
  const decrypted = Buffer.concat([
    cipher.update(packed.subarray(28)),
    cipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as unknown;
}
