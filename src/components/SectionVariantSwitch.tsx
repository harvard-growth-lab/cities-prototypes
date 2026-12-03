import { useEffect, useState } from "react";
import { CD_VARIANTS, type CdVariant } from "./constraintsVariants";
import { VariantPill } from "./VariantPill";

/** The section study's own control (VariantPill), up only while Constraints
 *  Diagnosis is on screen. */
export function SectionVariantSwitch({
  variant,
  onChange,
}: {
  variant: CdVariant;
  onChange: (v: CdVariant) => void;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const slot = document.getElementById("constraints-slot");
    if (!slot) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => setShown(e.isIntersecting)),
      { root: slot.closest(".pages"), threshold: 0 },
    );
    io.observe(slot);
    return () => io.disconnect();
  }, []);

  if (!shown) return null;
  return <VariantPill name="Constraints Diagnosis" options={CD_VARIANTS} value={variant} onChange={onChange} />;
}
