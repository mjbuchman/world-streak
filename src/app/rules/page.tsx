import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { RulesContent } from "@/components/RulesContent";
import { PageShell } from "@/components/ui/PageShell";
import { RULES_CONFIG } from "@/lib/rules";

// Unlinked and unindexed since the sweepstakes was dropped (T281); only the sign-up form still links here.
export const metadata: Metadata = { title: "Official rules", robots: { index: false } };

export default function RulesPage() {
  return (
    <PageShell title="Official rules" backHref="/">
      <RulesContent config={RULES_CONFIG} />
      <AdSlot name="rules" />
    </PageShell>
  );
}
