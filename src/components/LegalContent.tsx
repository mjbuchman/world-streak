import type { RulesSection } from "@/lib/rules";
import styles from "./LegalContent.module.css";

/** A legal page's sections in one readable column (T319), with a "Draft" note on top while the text is not final. */
export function LegalContent({ sections, draftNote }: { sections: RulesSection[]; draftNote?: string }) {
  return (
    <div className={styles.legal}>
      {draftNote && (
        <p className={styles.draft} role="note">
          {draftNote}
        </p>
      )}
      {sections.map((section) => (
        <section key={section.heading} aria-label={section.heading} className={styles.section}>
          <h2 className={styles.heading}>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
    </div>
  );
}
