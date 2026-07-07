// Ambient module declarations for non-code imports that `tsc --noEmit` can't
// resolve on its own (Next/webpack handles them at build time). Leaflet ships a
// stylesheet we import for the map; declaring it here keeps the typecheck green.
declare module "*.css";
