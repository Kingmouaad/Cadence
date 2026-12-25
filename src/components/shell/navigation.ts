import type { IconName } from "@/components/ui/icons";

type NavItem = { href: string; label: string; icon: IconName; usesRange: boolean };

/** Adding a screen to the sidebar means adding one line here. */
export const MAIN_NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview", usesRange: true },
  { href: "/analytics", label: "Analytics", icon: "analytics", usesRange: true },
  { href: "/users", label: "Users", icon: "users", usesRange: false },
  { href: "/revenue", label: "Revenue", icon: "revenue", usesRange: true },
  { href: "/pages", label: "Pages", icon: "pages", usesRange: true },
];

export const BOTTOM_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: "settings", usesRange: false },
  { href: "/profile", label: "Profile", icon: "profile", usesRange: false },
];

export const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export const usesRange = (pathname: string) => MAIN_NAV.some((item) => item.usesRange && isActive(pathname, item.href));
