// Zod schemas for everything a browser can send us. Shared by server actions and tests.
import { z } from "zod";
import { ASSIGNABLE_ROLES } from "./permissions";

export const personName = z.string().trim().min(1, "Enter a name.").max(80, "Keep the name under 80 characters.");
export const emailAddress = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address."));
export const id = z.uuid("Unknown item.");
export const assignableRole = z.enum(ASSIGNABLE_ROLES, "Choose a role.");

export const TIMEZONES = [
  { value: "America/Los_Angeles", label: "Pacific Time" },
  { value: "America/New_York", label: "Eastern Time" },
  { value: "UTC", label: "UTC" },
  { value: "Europe/Paris", label: "Central European" },
  { value: "Asia/Tokyo", label: "Japan" },
] as const;

export const workspaceName = z.string().trim().min(1, "Enter a workspace name.").max(60, "Keep the name under 60 characters.");
export const workspaceSchema = z.object({
  name: workspaceName,
  slug: z.string().trim().toLowerCase().min(3, "The URL needs at least 3 characters.").max(40, "The URL is too long.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use only letters, numbers and single dashes in the URL."),
  timezone: z.enum(TIMEZONES.map((t) => t.value), "Choose a timezone."),
});

export const profileSchema = z.object({
  name: personName,
  email: emailAddress,
  company: z.string().trim().max(80, "Keep the company name under 80 characters."),
  /** Only needed when the email changes. */
  password: z.string().max(128).default(""),
});

const MAX_AVATAR_CHARS = 150_000;
/** The first bytes of a PNG, JPEG or WebP file, as they look in base64. */
const AVATAR = /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[A-Za-z0-9+/]*={0,2}$/;
export const avatarSchema = z.string().max(MAX_AVATAR_CHARS, "That image is too large.").regex(AVATAR, "Use a PNG, JPG or WebP image.");

export const customerSchema = z.object({
  id,
  name: personName,
  email: emailAddress,
  plan: z.enum(["FREE", "PRO", "ENTERPRISE"]),
  status: z.enum(["ACTIVE", "TRIALING", "INVITED", "SUSPENDED"]),
});

export const inviteSchema = z.object({ email: emailAddress, role: assignableRole });
export const apiKeyName = z.string().trim().min(1, "Give the key a name.").max(40, "Keep the name under 40 characters.");

export const PREFERENCE_KEYS = ["productUpdates", "weeklyReport", "mentions", "comments", "security", "marketing"] as const;
export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];
export const preferenceSchema = z.object({ key: z.enum(PREFERENCE_KEYS), on: z.boolean() });

/** Only paths inside this app, so a crafted ?next= link cannot send people to another site. */
export function safeNextPath(value: unknown): string {
  return typeof value === "string" && /^\/[a-z0-9]/i.test(value) && !value.includes("\\") ? value : "/overview";
}
