"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Keyhole } from "@/components/brand/Keyhole";
import { Spinner } from "@/components/ui/Spinner";
import { CYNIC_LINES } from "@/config/cynic";
import { FIRST_CYCLE_START } from "@/config/cycle";
import { longDayLabel } from "@/lib/dates";
import { dollars } from "@/lib/prize";
import { type Donation, isVaultBody, type VaultBody } from "@/lib/vault";
import { usePolledReading } from "./usePolledReading";
import styles from "./VaultPanel.module.css";

/** "2 more days until Cynic pays $3", or the top rate once no higher step is left. */
function stepLine({ stakeCents, nextStep }: VaultBody): string {
  if (!nextStep) return `Top rate. Cynic pays ${dollars(stakeCents)} for every night the world survives.`;
  const days = nextStep.inDays === 1 ? "1 more day" : `${nextStep.inDays} more days`;
  return `${days} until Cynic pays ${dollars(nextStep.amountCents)}`;
}

/** The vault-door card (T311): the round door with its glowing keyhole, the facts beside it. */
function Frame({ children, linked = true }: { children: ReactNode; linked?: boolean }) {
  return (
    <section aria-label="The Vault" className={styles.card}>
      <div className={styles.door}>
        <span className={styles.ring} />
        <Keyhole size={24} glow />
      </div>
      <div className={styles.facts}>
        {children}
        {linked && (
          <Link href="/vault" className={styles.link}>
            How the Vault works
          </Link>
        )}
      </div>
    </section>
  );
}

/**
 * The Vault on the home page (T288): this cycle's total, tonight's stake and the distance to the
 * next step, polled with the meter. Before the first cycle it says when the Vault opens instead.
 */
export function VaultPanel() {
  const { body, failed } = usePolledReading("/api/vault", isVaultBody);

  if (!body) {
    return <Frame>{failed ? <p className={styles.muted}>The Vault is unavailable right now.</p> : <Spinner label="Loading the Vault" />}</Frame>;
  }
  return <VaultCard body={body} />;
}

/** The card for a reading already in hand; /vault passes `linked={false}` since it is that page (T318). */
export function VaultCard({ body, linked = true }: { body: VaultBody; linked?: boolean }) {
  if (!body.cycle) {
    return (
      <Frame linked={linked}>
        <p className={styles.eyebrow}>The Vault</p>
        <p>The Vault opens on {longDayLabel(FIRST_CYCLE_START)}. Nothing is deposited before then.</p>
      </Frame>
    );
  }
  return (
    <Frame linked={linked}>
      <p className={styles.eyebrow}>The Vault · Cycle {body.cycle.number}</p>
      <p className={styles.total}>{dollars(body.totalCents)}</p>
      {body.totalCents === 0 && <p className={styles.muted}>Nothing in the Vault yet this cycle.</p>}
      <p className={styles.stake}>+{dollars(body.stakeCents)} tonight, if you survive.</p>
      <p className={styles.muted}>{stepLine(body)}</p>
      <p className={styles.cynic}>{CYNIC_LINES.stake}</p>
      {body.cycle.charityName && <p className={styles.muted}>This cycle&apos;s Vault goes to {body.cycle.charityName}.</p>}
      {body.lastDonation && <LastDonation donation={body.lastDonation} />}
    </Frame>
  );
}

function LastDonation({ donation }: { donation: Donation }) {
  return (
    <p className={styles.muted}>
      Cycle {donation.cycleNumber} gave {dollars(donation.amountCents)} to {donation.charityName} on {longDayLabel(donation.donatedOn)}.
      {donation.receiptUrl && (
        <>
          {" "}
          <a href={donation.receiptUrl} className={styles.link} rel="noopener noreferrer" target="_blank">
            Receipt for cycle {donation.cycleNumber}
          </a>
        </>
      )}
    </p>
  );
}
