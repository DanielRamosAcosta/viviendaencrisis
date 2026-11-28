/**
 * next/image loader for images optimized at build time (scripts/images/variants.mts): maps a source and
 * a srcset width to its static file in /_img, so no image is encoded at runtime.
 *
 * Sources are static imports of public/images/*, which Next serves content-hashed as
 * /_next/static/media/<name>.<hash>.<ext>; the hash becomes a version query so the long-lived immutable
 * cache of /_img (next.config headers) is busted whenever the image changes. Plain /images/<file> paths
 * also resolve. Anything else (remote or other paths) is returned unchanged.
 */
export type ImageFormat = "avif" | "webp";

const STATIC_MEDIA = /^\/_next\/static\/media\/(.+)\.([\w-]+)\.(?:avif|webp|png|jpe?g)$/i;
const PUBLIC_IMAGE = /^\/images\/(.+)\.(?:avif|webp|png|jpe?g)$/i;

export function variantUrl(src: string, width: number, format: ImageFormat): string {
  const media = STATIC_MEDIA.exec(src);
  if (media) return `/_img/${media[1]}-${width}.${format}?v=${media[2]}`;
  const local = PUBLIC_IMAGE.exec(src);
  if (local) return `/_img/${local[1]}-${width}.${format}`;
  return src;
}

export const avifLoader = ({ src, width }: { src: string; width: number }) =>
  variantUrl(src, width, "avif");

/** Default loader (images.loaderFile): WebP, which every supported browser decodes. */
export default function webpLoader({ src, width }: { src: string; width: number }) {
  return variantUrl(src, width, "webp");
}
