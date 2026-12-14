/** Copy with its placeholders marked: every [bracketed] run takes the
 *  prototype's placeholder dress (.ph, src/components/figures.css), as the
 *  walk's captions and the analysis's lead rows do. */
export function Ph({ children }: { children: string }) {
  return (
    <>
      {children.split(/(\[[^\]]+\])/g).map((run, i) =>
        run.startsWith("[") ? (
          <span key={i} className="ph">
            {run}
          </span>
        ) : (
          run
        ),
      )}
    </>
  );
}

/** a run of paragraphs, each possibly a placeholder */
export function Paras({ items }: { items: readonly string[] }) {
  return (
    <>
      {items.map((t, i) => (
        <p key={i}>
          <Ph>{t}</Ph>
        </p>
      ))}
    </>
  );
}
