// The one place that maps database values to the words people read.
export const PLAN_LABELS = { FREE: "Free", PRO: "Pro", ENTERPRISE: "Enterprise" } as const;
export const STATUS_LABELS = {
  ACTIVE: "Active", TRIALING: "Trialing", INVITED: "Invited", SUSPENDED: "Suspended",
} as const;
export const ITEM_LABELS = { PRO: "Pro", ENTERPRISE: "Enterprise", ADDON: "Add-ons" } as const;
export const PAYMENT_LABELS = { PAID: "Paid", REFUNDED: "Refunded", FAILED: "Failed" } as const;
export const ROLE_LABELS = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member", VIEWER: "Viewer" } as const;
export const DEVICE_LABELS = { DESKTOP: "Desktop", MOBILE: "Mobile", TABLET: "Tablet" } as const;
