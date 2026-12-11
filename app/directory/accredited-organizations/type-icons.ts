import type { GlyphName } from "../../_components/site/Glyph";
import type { AccreditationTypeId } from "@/app/_data/accredited-organizations";

/**
 * The icon of each "Accredited as" type — the register's filter chips and the
 * profile pages' type tags. A plain module (not "use client") so server and
 * client components can both import it.
 */
export const TYPE_ICON: Record<AccreditationTypeId, GlyphName> = {
  training: "graduation",
  healthcare: "heart-pulse",
  school: "school",
  "management-systems": "layers",
  personnel: "id-card",
  product: "package",
  "testing-lab": "flask",
  "calibration-lab": "gauge",
  inspection: "search-check",
  proficiency: "target",
  other: "badge-check",
};
