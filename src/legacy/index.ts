/** Boots v-3's page once its markup — and the React slots inside it — are in
 *  the DOM. See src/legacy/README.md for what lives here and why. */

import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css"; // the vector basemaps' controls (main links it in its head)
/* the data scripts, in main's order (DATA_SCRIPTS in scripts/v3/port.mjs) */
import "./xch_geo.js"; // sets window.XCH_GEO_RAW, which the maps read
import "./who-2024.js"; // sets window.WHO_2024 (+ the compare tables), Who am I?'s four measures
import "./doing-2024.js"; // …window.DOING, How am I doing?'s yearly series
import "./admin-sectors-2023.js"; // …window.ADMIN_SECTORS_2023, the admin's sectors
import "./admin-sectors-2013.js"; // …window.ADMIN_SECTORS_2013, the same ten years before
import "./who-scatter-2024.js"; // …window.WHO_SCATTER_2024, every US admin for its scatter
import "./who-metro-scatter-2024.js"; // …window.WHO_METRO_SCATTER_2024, every US metro for its scatter
import "./who-scatter-2014.js"; // …window.WHO_SCATTER_2014, the admins ten years before
import "./who-metro-scatter-2014.js"; // …window.WHO_METRO_SCATTER_2014, the metros ten years before
import "./who-points-2024.js"; // …window.WHO_POINTS_2024, where those dots sit on its map
import "./who_commute_geo.js"; // …window.WHO_COMMUTE_GEO, the outlines its commuting maps draw
import "./industries-2024.js"; // sets window.BOSTON_INDUSTRIES_2024, which Metro Industries reads
import "./industries-2014.js"; // …and window.BOSTON_INDUSTRIES_2014, for its change over time
import landingBg from "./assets/landing-page.webp";
import { loadTreemaps } from "./treemap.js";
import { initPage } from "./v3-page.js";
import type { CitiesBridge, LegacyApi } from "./bridge";

let api: LegacyApi | null = null;

/** Runs v-3's scripts in the order main ran them — the two inline scripts,
 *  then treemap.js's init (which main deferred to DOMContentLoaded).
 *  Idempotent: StrictMode mounts twice, and the page lives as long as the
 *  app. */
export function initLegacy(bridge: CitiesBridge): LegacyApi {
  if (api) return api;
  window.__cities = bridge;
  /* the landing image, bundled: v3.css reads it through this property */
  document.documentElement.style.setProperty("--map-asset", `url("${landingBg}")`);
  api = initPage();
  loadTreemaps()();
  return api;
}
