import type { Role } from "@/generated/prisma/enums";

/** Everything in the app that not every member may do. */
export type Permission =
  | "customers:edit"
  | "customers:export"
  | "workspace:update"
  | "members:manage"
  | "apiKeys:manage"
  | "sampleData:manage"
  | "workspace:transfer"
  | "workspace:delete";

const MEMBER: Permission[] = ["customers:edit", "customers:export"];
const ADMIN: Permission[] = [...MEMBER, "workspace:update", "members:manage", "apiKeys:manage", "sampleData:manage"];
const OWNER: Permission[] = [...ADMIN, "workspace:transfer", "workspace:delete"];

const PERMISSIONS: Record<Role, readonly Permission[]> = { VIEWER: [], MEMBER, ADMIN, OWNER };

export function can(role: Role, permission: Permission): boolean {
  return PERMISSIONS[role].includes(permission);
}

/** Roles an admin may hand out. Ownership only moves through a transfer. */
export const ASSIGNABLE_ROLES = ["ADMIN", "MEMBER", "VIEWER"] as const;
