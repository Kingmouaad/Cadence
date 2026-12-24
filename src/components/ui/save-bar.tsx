import { Button } from "./button";
import { FormError } from "./field";

type SaveBarProps = { pending: boolean; saved: boolean; error: string; disabled?: boolean };

/** The bottom row of a settings form: message on the left of the submit button. */
export function SaveBar({ pending, saved, error, disabled = false }: SaveBarProps) {
  return (
    <div className="mt-[18px] flex items-center justify-end gap-3">
      <FormError>{error}</FormError>
      <span role="status" className="text-[12.5px] font-semibold text-up">{saved && !pending && !error ? "Saved" : ""}</span>
      <Button type="submit" variant="primary" disabled={pending || disabled}>{pending ? "Saving…" : "Save changes"}</Button>
    </div>
  );
}
