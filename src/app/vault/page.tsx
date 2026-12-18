import type { Metadata } from "next";
import { PageShell } from "@/components/ui/PageShell";
import { VaultExplainer } from "@/components/VaultExplainer";
import { VaultCard } from "@/components/VaultPanel";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ladderRows } from "@/lib/vault";
import { readDonations, readLadder, readVault } from "@/lib/vaultRead";

export const metadata: Metadata = { title: "How the Vault works" };

/** How the Vault works (T289): public, read with the visitor's client (every table it reads is public). */
export default async function VaultPage() {
  const db = await createSupabaseServerClient();
  const [ladder, vault, donations] = await Promise.all([readLadder(db), readVault(db, new Date()), readDonations(db)]);
  return (
    <PageShell title="How the Vault works" backHref="/">
      <VaultCard body={vault} linked={false} />
      <VaultExplainer ladder={ladderRows(ladder)} vault={vault} donations={donations} />
    </PageShell>
  );
}
