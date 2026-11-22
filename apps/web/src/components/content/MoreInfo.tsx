import { SectionHeader } from "@/components/ui/SectionHeader";
import styles from "./Content.module.css";

export interface MoreInfoItem {
  q: string;
  a: string;
}

/** Progressive disclosure for the long explanations of a hub page: a titled list of `<details>`. */
export function MoreInfo({
  id,
  title,
  items,
}: {
  id: string;
  title: string;
  items: MoreInfoItem[];
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <SectionHeader id={id} title={title} />
      <div className={styles.faq}>
        {items.map((item) => (
          <details key={item.q}>
            <summary>
              <h3 className={styles.faqQ}>{item.q}</h3>
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
