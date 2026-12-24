import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-content-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-fg-2">It may have been moved, or you may not have access to it.</p>
      <Link href="/overview" className={buttonClass("ghost", "justify-self-center")}>Back to overview</Link>
    </main>
  );
}
