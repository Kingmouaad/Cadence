import { initials } from "@/lib/format";

const COLORS = ["#5059b8", "#3b7a6c", "#a3557f", "#8f6a2c", "#5f6a78", "#7460b3"];

/** The same person always gets the same colour. */
function colorFor(name: string): string {
  let sum = 0;
  for (const character of name) sum += character.charCodeAt(0);
  return COLORS[sum % COLORS.length];
}

type AvatarProps = { name: string; image?: string | null; size?: number };

/** Decorative: the name is always written next to it, so screen readers skip it. */
export function Avatar({ name, image, size = 30 }: AvatarProps) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-cover bg-center font-semibold text-white"
      style={{
        width: size, height: size, fontSize: size < 40 ? 11 : size * 0.31,
        ...(image ? { backgroundImage: `url("${image}")` } : { backgroundColor: colorFor(name) }),
      }}
    >
      {image ? "" : initials(name)}
    </span>
  );
}
