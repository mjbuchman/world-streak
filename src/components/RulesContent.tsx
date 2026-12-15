import { LegalContent } from "@/components/LegalContent";
import { isDraft, rulesSections, type RulesConfig } from "@/lib/rules";

/** The official rules, with a "Draft" banner while any sponsor detail is a placeholder (T38). */
export function RulesContent({ config }: { config: RulesConfig }) {
  return (
    <LegalContent
      sections={rulesSections(config)}
      draftNote={isDraft(config.sponsor) ? "Draft: these rules are not final and the prize draw is not open yet." : undefined}
    />
  );
}
