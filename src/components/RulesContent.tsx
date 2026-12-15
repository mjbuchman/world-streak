import { LegalContent } from "@/components/LegalContent";
import { rulesSections, type RulesConfig } from "@/lib/rules";

/** The official rules (T38), marked as a draft until a legal review. */
export function RulesContent({ config }: { config: RulesConfig }) {
  return <LegalContent sections={rulesSections(config)} draftNote="Draft: these rules have not had a legal review yet." />;
}
