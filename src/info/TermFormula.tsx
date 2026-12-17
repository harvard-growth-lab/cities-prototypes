import { FORMULAS } from "./formulas";
import { Ph } from "./Ph";

/* A term's equations, under its "How It's Measured" (2026-12-10, the
   user's call: the more advanced material sits under a toggle and is not
   shown by default). A plain disclosure, closed until asked for: the
   equations as the Atlas's glossary sets them (./formulas.ts says where
   each is from), what the symbols stand for, and how it carries over to
   this tool. The equations are MathML, which the browser draws itself. */

const math = (inner: string, block = false) => ({ __html: `<math${block ? ' display="block"' : ""}>${inner}</math>` });

export function TermFormula({ id }: { id: string }) {
  const f = FORMULAS[id];
  if (!f) return null;
  return (
    <details className="ip-formula">
      <summary>
        <span className="ip-formula-show">Show the Formula</span>
        <span className="ip-formula-hide">Hide the Formula</span>
      </summary>
      <div className="ip-formula-body">
        {f.lines.map((line, k) => (
          <div className="ip-eq" key={k}>
            {/* may carry inline MathML, so it is set as HTML, in the placeholder dress Ph gives the rest */}
            {line.says && (
              <p>
                <span className="ph" dangerouslySetInnerHTML={{ __html: line.says }} />
              </p>
            )}
            {line.math && <div className="ip-eq-math" dangerouslySetInnerHTML={math(line.math, true)} />}
          </div>
        ))}
        {f.where && (
          <dl className="ip-eq-where">
            {f.where.map(([symbol, text], k) => (
              <div key={k}>
                <dt dangerouslySetInnerHTML={math(symbol)} />
                <dd>
                  <Ph>{text}</Ph>
                </dd>
              </div>
            ))}
          </dl>
        )}
        {f.note && (
          <p>
            <Ph>{f.note}</Ph>
          </p>
        )}
        {f.unsure && (
          <p>
            <Ph>{f.unsure}</Ph>
          </p>
        )}
        <p className="ip-eq-source">
          <Ph>{f.source}</Ph>
        </p>
      </div>
    </details>
  );
}
