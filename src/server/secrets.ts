import { createHash, randomBytes } from "node:crypto";

/** Fast hashing is fine here: these are long random values, not guessable passwords. */
export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** A new API key. `key` is shown once; only `hash` and `display` are stored. */
export function generateApiKey() {
  const key = `cad_live_${randomBytes(24).toString("hex")}`;
  return { key, hash: hashSecret(key), display: `${key.slice(0, 13)}••••••${key.slice(-4)}` };
}
