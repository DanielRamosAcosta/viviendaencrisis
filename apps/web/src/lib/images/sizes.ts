/**
 * Responsive widths shared by next.config (next/image srcset candidates) and the build-time variant
 * generator (scripts/images/variants.mts), so every width a srcset can ask for exists as a static file.
 * Curated sources are at most 1200 px wide, so larger device sizes would only duplicate the 1200 w file.
 */
export const DEVICE_SIZES = [640, 750, 828, 1080, 1200];
// Defaults plus 480/560 so ~300 px mobile images at DPR 1.75–2 are not served at 640 w.
export const IMAGE_SIZES = [32, 48, 64, 96, 128, 256, 384, 480, 560];
