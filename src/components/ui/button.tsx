import type { ComponentProps } from "react";

const BASE = "tap inline-flex items-center justify-center gap-[7px] whitespace-nowrap text-[13px] transition disabled:pointer-events-none disabled:opacity-50";
const VARIANTS = {
  primary: "rounded-[9px] bg-accent px-3.5 py-2 font-semibold text-white shadow-accent hover:brightness-110",
  ghost: "rounded-lg border border-line bg-bg px-3 py-[7px] font-medium text-fg-2 hover:border-line-strong hover:bg-card-2 hover:text-fg",
  danger: "rounded-lg border border-down/45 bg-down-soft px-3 py-[7px] font-semibold text-down hover:bg-down/25",
  ghostDanger: "rounded-lg border border-line bg-bg px-3 py-[7px] font-medium text-fg-2 hover:border-down/45 hover:bg-down-soft hover:text-down",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

/** The same look for links, which must stay <a> elements. */
export function buttonClass(variant: ButtonVariant, extra = ""): string {
  return `${BASE} ${VARIANTS[variant]} ${extra}`;
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button({ variant = "ghost", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
