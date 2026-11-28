import { getImageProps, type ImageProps, type StaticImageData } from "next/image";
import { preload as preloadResource } from "react-dom";
import { avifLoader } from "@/lib/images/loader";

type PictureProps = Omit<ImageProps, "src" | "loader" | "priority" | "sizes"> & {
  /** Static import of a public/images/* file (optimized at build time by scripts/images/variants.mts). */
  src: StaticImageData;
  sizes: string;
};

/**
 * Responsive image served from build-time AVIF + WebP variants, with no runtime optimizer:
 * <picture> lets the browser pick AVIF when it decodes it and fall back to the WebP <img>
 * (next/image props: width/height from the static import, srcset/sizes, lazy loading by default).
 * `preload` marks the LCP image: eager, high priority and preloaded as AVIF.
 * The images are opaque, so a blur placeholder simply stays painted behind the loaded image.
 */
export function Picture({ preload, loading, fetchPriority, ...props }: PictureProps) {
  const common = {
    ...props,
    loading: preload ? ("eager" as const) : loading,
    fetchPriority: preload ? ("high" as const) : fetchPriority,
  };
  const avif = getImageProps({ ...common, loader: avifLoader }).props;
  const { props: img } = getImageProps(common);
  if (preload && avif.srcSet) {
    preloadResource(avif.src, {
      as: "image",
      imageSrcSet: avif.srcSet,
      imageSizes: props.sizes,
      fetchPriority: "high",
      type: "image/avif",
    });
  }
  return (
    // display: contents keeps the <img> laid out exactly as a direct child of its container
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={avif.srcSet} sizes={avif.sizes} />
      <img {...img} alt={props.alt} />
    </picture>
  );
}
