import { getTranslations } from "next-intl/server";
import type { GlyphName } from "./Glyph";
import type { HubCard } from "./HubCards";
import type { MoreInfoItem } from "./MoreInfo";

export interface HubEntry {
  key: string;
  href: string;
  glyph: GlyphName;
  /** Replaces `{count}` in the card's figure (e.g. the number of FAQ items). */
  count?: number;
}

/** Builds the cards (and optional disclosure items) of a hub page from `content.<hub>.*` messages. */
export async function loadHub(hub: "prices" | "data" | "about", entries: HubEntry[]) {
  const t = await getTranslations(`content.${hub}`);
  const cards: HubCard[] = entries.map(({ key, href, glyph, count }) => ({
    href,
    glyph,
    title: t(`cards.${key}.title`),
    line: t(`cards.${key}.line`),
    figure: t(`cards.${key}.figure`, { count: count ?? 0 }),
    figureLabel: t(`cards.${key}.figureLabel`),
  }));
  const more = t.has("more") ? (t.raw("more") as MoreInfoItem[]) : [];
  return { t, cards, more, moreTitle: t.has("moreTitle") ? t("moreTitle") : "" };
}
