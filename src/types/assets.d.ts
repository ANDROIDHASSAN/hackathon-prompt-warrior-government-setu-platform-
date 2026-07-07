// Ambient declarations for non-code imports (side-effect CSS, e.g. Leaflet's
// stylesheet loaded client-side in GrievanceMap). Lets `tsc` resolve the module
// while the bundler (Turbopack/webpack) handles the actual asset at build time.
declare module "*.css";
