import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface VariantOption<T extends string> {
  id: T;
  label: string;
  note: string;
}

/** A study's own control: a dark pill at the bottom left of the window —
 *  it belongs to the study, not the tool — naming what is being varied and
 *  the version on screen, and opening the list of versions above it. Drawn
 *  into the body, so it holds its corner whatever scrolls. Dressed by
 *  .cd-sv* (src/components/open-diagnosis.css). */
export function VariantPill<T extends string>({
  name,
  options,
  value,
  onChange,
  className,
}: {
  /** what is being varied: "Constraints Diagnosis", "About", "Glossary" */
  name: string;
  options: readonly VariantOption<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const now = options.find((s) => s.id === value) ?? options[0];
  return createPortal(
    <div className={"cd-sv" + (className ? ` ${className}` : "")} ref={box}>
      {open && (
        <div className="cd-sv-panel" role="menu" aria-label={`${name} versions`}>
          {options.map((s) => (
            <button
              key={s.id}
              type="button"
              role="menuitemradio"
              aria-checked={s.id === value}
              className={"cd-sv-opt" + (s.id === value ? " is-on" : "")}
              onClick={() => {
                setOpen(false);
                if (s.id !== value) onChange(s.id);
              }}
            >
              <b>{s.label}</b>
              <span>{s.note}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={"cd-sv-btn" + (open ? " open" : "")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="cd-sv-k">{name}</span>
        <span className="cd-sv-now">{now.label}</span>
        <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true">
          <path d="M1 5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}
