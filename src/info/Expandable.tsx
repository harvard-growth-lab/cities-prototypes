import type { ReactNode } from "react";

/** One row of the Atlas glossary's (and Metroverse's FAQ's) list: the term
 *  on a tinted bar with a plus at its end, opening what it heads. Rows go inside a <dl className="ip-exp">. */
export function ExpandRow({
  id,
  head,
  open,
  onToggle,
  here,
  children,
}: {
  id: string;
  head: ReactNode;
  open: boolean;
  onToggle: () => void;
  /** the row the address points at */
  here?: boolean;
  children: ReactNode;
}) {
  const panel = `${id}-panel`;
  return (
    <div id={id} className={"ip-exp-row" + (open ? " is-open" : "") + (here ? " is-here" : "")}>
      <dt>
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
          <span>{head}</span>
          {/* the plus loses its upright when the row is open */}
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M2.5 8h11" />
            {!open && <path d="M8 2.5v11" />}
          </svg>
        </button>
      </dt>
      <dd id={panel} hidden={!open}>
        {children}
      </dd>
    </div>
  );
}
