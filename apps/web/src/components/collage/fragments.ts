import crowdInk from "../../../public/images/fragments/crowd-ink.webp";
import crowd from "../../../public/images/fragments/crowd.webp";
import fistInk from "../../../public/images/fragments/fist-ink.webp";
import fist from "../../../public/images/fragments/fist.webp";
import handEnvelopeInk from "../../../public/images/fragments/hand-envelope-ink.webp";
import handEnvelope from "../../../public/images/fragments/hand-envelope.webp";
import handKeysInk from "../../../public/images/fragments/hand-keys-ink.webp";
import handKeys from "../../../public/images/fragments/hand-keys.webp";
import forRentInk from "../../../public/images/fragments/se-alquila-ink.webp";
import forRent from "../../../public/images/fragments/se-alquila.webp";
import windowsInk from "../../../public/images/fragments/windows-ink.webp";
import windows from "../../../public/images/fragments/windows.webp";

/**
 * Photomontage fragments: AI-generated photographs cut out and printed as halftone on a transparent
 * sheet (scripts/images/cutout.mts). `duo` is the two-ink print (red + black) for paper surfaces;
 * `ink` is the black plate alone, for laying over the red blocks. Decorative: always empty alt.
 */
export const fragments = {
  crowd: { duo: crowd, ink: crowdInk },
  fist: { duo: fist, ink: fistInk },
  handEnvelope: { duo: handEnvelope, ink: handEnvelopeInk },
  handKeys: { duo: handKeys, ink: handKeysInk },
  forRent: { duo: forRent, ink: forRentInk },
  windows: { duo: windows, ink: windowsInk },
} as const;

export type FragmentName = keyof typeof fragments;
export type FragmentInk = "duo" | "ink";
