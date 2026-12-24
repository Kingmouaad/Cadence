import "server-only";
import { db } from "./db";
import { UserError } from "./errors";
import { generateApiKey, hashSecret } from "./secrets";

const MAX_KEYS = 20;

export function listApiKeys(workspaceId: string) {
  return db.apiKey.findMany({
    where: { workspaceId },
    select: { id: true, name: true, display: true, createdAt: true, lastUsedAt: true },
    orderBy: { createdAt: "asc" },
  });
}

/** Returns the full key. This is the only moment it exists outside the caller's hands. */
export async function createApiKey(workspaceId: string, name: string): Promise<string> {
  if ((await db.apiKey.count({ where: { workspaceId } })) >= MAX_KEYS) {
    throw new UserError(`A workspace can have ${MAX_KEYS} keys. Revoke one first.`);
  }
  const { key, hash, display } = generateApiKey();
  await db.apiKey.create({ data: { workspaceId, name, hash, display } });
  return key;
}

export async function revokeApiKey(workspaceId: string, id: string): Promise<void> {
  const { count } = await db.apiKey.deleteMany({ where: { id, workspaceId } });
  if (count === 0) throw new UserError("That key no longer exists.");
}

/** Finds the workspace a key belongs to and records that it was used. */
export async function workspaceForKey(key: string) {
  const [found] = await db.apiKey.updateManyAndReturn({
    where: { hash: hashSecret(key) },
    data: { lastUsedAt: new Date() },
    select: { workspace: { select: { id: true, timezone: true } } },
  });
  return found?.workspace ?? null;
}
