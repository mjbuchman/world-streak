import type { Metadata } from "next";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { CycleCharityForm, DonationForm, VaultLadderForm } from "@/components/VaultAdminForms";
import { type AdminVaultCycle, readVaultAdmin } from "@/lib/adminVault";
import { requireAdminPage } from "@/lib/adminPage";
import { gameDateAt } from "@/lib/gameDay";
import { dollars } from "@/lib/prize";
import { dayLabel } from "@/lib/streak/streak";
import { ladderRows } from "@/lib/vault";
import { readLadder } from "@/lib/vaultRead";

export const metadata: Metadata = { title: "Vault", robots: { index: false } };

/** The amount field's starting value: the Vault total in dollars, cents only when there are some. */
const plainDollars = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));

function Donation({ cycle, today }: { cycle: AdminVaultCycle; today: string }) {
  if (cycle.donatedOn !== null) {
    return (
      <p>
        Donated {dollars(cycle.donationCents ?? 0)} to {cycle.charityName} on {dayLabel(cycle.donatedOn)}.{" "}
        {cycle.receiptUrl && (
          <a href={cycle.receiptUrl} rel="noopener noreferrer" target="_blank">
            Receipt
          </a>
        )}
      </p>
    );
  }
  if (cycle.endDate >= today) return <p>The donation can be recorded after the cycle ends.</p>;
  if (cycle.charityName === null) return <p>Set the charity before recording the donation.</p>;
  return <DonationForm cycle={cycle.number} totalDollars={plainDollars(cycle.vaultCents ?? 0)} />;
}

/** The Vault ladder and each cycle's charity and donation (T290, T291). A 404 for non-admins. */
export default async function VaultAdminPage() {
  const db = await requireAdminPage();
  const [ladder, cycles] = await Promise.all([readLadder(db), readVaultAdmin(db)]);
  const today = gameDateAt(new Date());
  return (
    <PageShell title="Vault" backHref="/admin">
      <Surface as="section" aria-labelledby="ladder-heading">
        <h2 id="ladder-heading">Ladder</h2>
        <VaultLadderForm ladder={ladderRows(ladder)} />
      </Surface>
      {cycles.map((cycle) => (
        <Surface as="section" key={cycle.number} aria-labelledby={`cycle-${cycle.number}`}>
          <h2 id={`cycle-${cycle.number}`}>Cycle {cycle.number}</h2>
          <p>
            {dayLabel(cycle.startDate)} to {dayLabel(cycle.endDate)}
            {cycle.vaultCents !== null && `. Vault: ${dollars(cycle.vaultCents)}`}
          </p>
          {cycle.donatedOn === null ? (
            <CycleCharityForm cycle={cycle.number} name={cycle.charityName} note={cycle.charityNote} />
          ) : (
            cycle.charityNote && <p>{cycle.charityNote}</p>
          )}
          <Donation cycle={cycle} today={today} />
        </Surface>
      ))}
    </PageShell>
  );
}
