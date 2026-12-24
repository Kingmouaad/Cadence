import { type ComponentProps, type ReactNode, useId } from "react";

export const INPUT = "w-full rounded-[9px] border border-line bg-bg px-[11px] py-[9px] text-[13.5px] text-fg transition-colors focus:border-accent disabled:opacity-60";

/** Connects a label (and optional hint) to its input, so screen readers announce both. */
function Labelled({ label, hint, children }: { label: string; hint?: ReactNode; children: (ids: { id: string; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-fg-2">{label}</label>
      {children({ id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && <p id={`${id}-hint`} className="text-xs text-fg-3">{hint}</p>}
    </div>
  );
}

type TextFieldProps = ComponentProps<"input"> & { label: string; hint?: ReactNode; prefix?: string };

export function TextField({ label, hint, prefix, className = "", ...props }: TextFieldProps) {
  return (
    <Labelled label={label} hint={hint}>
      {(ids) => prefix ? (
        <div className="flex">
          <span className="flex items-center rounded-l-[9px] border border-r-0 border-line bg-card-2 px-[11px] text-[13px] text-fg-3">{prefix}</span>
          <input {...ids} {...props} className={`${INPUT} min-w-0 rounded-l-none ${className}`} />
        </div>
      ) : <input {...ids} {...props} className={`${INPUT} ${className}`} />}
    </Labelled>
  );
}

type SelectFieldProps = ComponentProps<"select"> & { label: string; hint?: ReactNode };

export function SelectField({ label, hint, ...props }: SelectFieldProps) {
  return <Labelled label={label} hint={hint}>{(ids) => <select {...ids} {...props} className={INPUT} />}</Labelled>;
}

export function FormError({ children }: { children: ReactNode }) {
  return <p role="alert" className="text-[13px] font-medium text-down empty:hidden">{children}</p>;
}
