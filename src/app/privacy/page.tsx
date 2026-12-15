import type { Metadata } from "next";
import { LegalContent } from "@/components/LegalContent";
import { PageShell } from "@/components/ui/PageShell";
import { SPONSOR } from "@/config/sponsor";
import { privacySections } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy policy" backHref="/">
      <LegalContent sections={privacySections(SPONSOR)} draftNote="Draft: this policy has not had a legal review yet." />
    </PageShell>
  );
}
