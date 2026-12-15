import { Surface } from "@/components/ui/Surface";
import type { RulesSection } from "@/lib/rules";
import styles from "./RulesContent.module.css";

/** A legal page's sections, with a "Draft" note on top while the text is not final. */
export function LegalContent({ sections, draftNote }: { sections: RulesSection[]; draftNote?: string }) {
  return (
    <>
      {draftNote && (
        <p className={styles.draft} role="note">
          {draftNote}
        </p>
      )}
      {sections.map((section) => (
        <Surface as="section" key={section.heading} aria-label={section.heading}>
          <h2 className={styles.heading}>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Surface>
      ))}
    </>
  );
}
