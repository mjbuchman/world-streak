import type { Metadata } from "next";
import { LegalContent } from "@/components/LegalContent";
import { PageShell } from "@/components/ui/PageShell";
import { CONTACT_EMAIL } from "@/config/contact";
import { termsSections } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <PageShell title="Terms of use" backHref="/">
      <LegalContent sections={termsSections(CONTACT_EMAIL)} draftNote="Draft: these terms have not had a legal review yet." />
    </PageShell>
  );
}
