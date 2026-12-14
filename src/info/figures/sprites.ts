/* The glossary graphics' rendered props: 29 small WebP pictures in ./sprites, plain files that the graphics
   place by name. Nothing builds them and nothing fetches them: to add one, put a picture in the folder and its
   pixel size in the list below.

   Where they came from (2026-12-09 and 12-10, the user's calls: "consider making use of a high quality icon or
   3d asset pack", then "find higher quality assets to represent a house/city building"):

   - the everyday objects: NVIDIA SimReady assets (CC BY 4.0) as converted by codepawl/simready-glb, the models
     the Growth Lab's Complexity Ladder explainer ships, each rendered once from one angle;
   - the container: the Growth Lab's Malawi prototype's own sprite (a Poly Haven prop, CC0);
   - the buildings (house, cottage, office, tower, hospital, shop): Kenney's City Kit Suburban and Commercial
     (kenney.nl, CC0), rendered the same way with the kits' greys turned to the site's slate teal.

   The credit a CC BY licence asks for is on the glossary page (GlossaryPage.tsx, the SimReady objects only) and in the README. The script
   that rendered them was removed on 2026-12-10 with the rest of the glossary's build steps (the user's call: the
   glossary is to stay simple); it is in the local git ref refs/snapshots/glossary-21-terms-pick-a-city.
   The fork and the lamp are two of the pictures that script had rendered, taken back out of that ref as plain
   files on 2026-12-10 for the letter tiles' nine words (./letters.tsx).

   The sizes are each picture's pixels, which a drawing needs to keep its proportions.

   Sixteen more pictures are in ./sprites/region and are NOT listed here: the clusters of buildings and trees
   the Metro area and Admin area scene stands on its ground (./region.tsx, 2026-12-11, which lists them with the
   pixel each is placed by). They are the same Kenney kits, rendered a cluster at a time from an isometric angle.
   Since that scene replaced the two terms' first drawings, no graphic places the house, the cottage or the tower
   of this list; their files are still here.

   Eight more are in ./sprites/iso and are listed in ./iso.tsx (2026-12-14): two cities and six objects the
   Complexity term's illustrations stand on their ground, rendered from that same isometric angle. */

const urls = import.meta.glob<string>("./sprites/*.webp", { eager: true, query: "?url", import: "default" });

export const SPRITES = {
  battery: [240, 233],
  box: [240, 234],
  bucket: [232, 240],
  camera: [240, 226],
  chair: [165, 240],
  clock: [160, 240],
  compressor: [240, 190],
  cont_blue: [240, 149],
  corn: [240, 134],
  cottage: [240, 165],
  fork: [240, 137],
  forklift: [181, 240],
  fridge: [133, 240],
  glucose: [240, 129],
  hospital: [227, 240],
  house: [240, 216],
  lamp: [125, 240],
  mask: [240, 182],
  medicine: [118, 240],
  nut: [240, 209],
  office: [125, 240],
  robot: [177, 240],
  shelving: [221, 240],
  shop: [240, 226],
  soap: [240, 160],
  tire: [211, 240],
  toaster: [240, 225],
  tower: [101, 240],
  xray: [240, 174],
} as const satisfies Record<string, readonly [number, number]>;

export type SpriteName = keyof typeof SPRITES;

export const spriteUrl = (name: SpriteName) => urls[`./sprites/${name}.webp`];
