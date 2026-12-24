"use client";

import { Icon } from "@/components/ui/icons";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = theme;
    document.cookie = `cadence-theme=${theme}; path=/; max-age=31536000; samesite=lax`;
  }
  // CSS picks the icon from data-theme, so there is no React state to keep in step.
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark" className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] text-fg-2 transition-colors hover:bg-card-2 hover:text-fg">
      <Icon name="sun" size={17} className="light:hidden" />
      <Icon name="moon" size={17} className="hidden light:block" />
    </button>
  );
}
