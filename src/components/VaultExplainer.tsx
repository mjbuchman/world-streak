import tableStyles from "@/components/ui/DataTable.module.css";
import { CYCLE_LENGTH_DAYS, FIRST_CYCLE_START } from "@/config/cycle";
import { VAULT_FUNDING_STATEMENT } from "@/config/vault";
import { longDayLabel } from "@/lib/dates";
import { dollars } from "@/lib/prize";
import { type Donation, type LadderRow, type VaultBody } from "@/lib/vault";
import styles from "./VaultExplainer.module.css";

const days = (row: LadderRow) => (row.toStreakDay === null ? `Day ${row.fromStreakDay} on` : `Days ${row.fromStreakDay} to ${row.toStreakDay}`);

function Ladder({ rows }: { rows: LadderRow[] }) {
  return (
    <div className={tableStyles.scroll}>
      <table className={tableStyles.table}>
        <caption className="visually-hidden">The Vault ladder</caption>
        <thead>
          <tr>
            <th scope="col">Streak day</th>
            <th scope="col">Cynic pays per survived day</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.fromStreakDay}>
              <td>{days(row)}</td>
              <td>{dollars(row.amountCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Deposits({ vault }: { vault: VaultBody }) {
  if (!vault.cycle) return <p>The first cycle starts on {longDayLabel(FIRST_CYCLE_START)}. Nothing is deposited before then.</p>;
  if (vault.deposits.length === 0) return <p>No deposits yet this cycle.</p>;
  return (
    <div className={tableStyles.scroll}>
      <table className={tableStyles.table}>
        <caption className="visually-hidden">Deposits in cycle {vault.cycle.number}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Streak day</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {vault.deposits.map((deposit) => (
            <tr key={deposit.gameDate}>
              <td>{longDayLabel(deposit.gameDate)}</td>
              <td>{deposit.streakDay}</td>
              <td>{dollars(deposit.amountCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Donations({ donations }: { donations: Donation[] }) {
  if (donations.length === 0) return <p>No donations yet.</p>;
  return (
    <ul className={styles.donations}>
      {donations.map((donation) => (
        <li key={donation.cycleNumber}>
          <p className={styles.donation}>
            Cycle {donation.cycleNumber}: {dollars(donation.amountCents)} to {donation.charityName} on {longDayLabel(donation.donatedOn)}.
          </p>
          {donation.note && <p className={styles.muted}>{donation.note}</p>}
          {donation.receiptUrl && (
            <a href={donation.receiptUrl} className={styles.link} rel="noopener noreferrer" target="_blank">
              Receipt for cycle {donation.cycleNumber}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The body of /vault (T289): how the Vault fills, where it goes, and where its money comes from. */
export function VaultExplainer({ ladder, vault, donations }: { ladder: LadderRow[]; vault: VaultBody; donations: Donation[] }) {
  return (
    <>
      <section className={styles.section} aria-labelledby="vault-ladder">
        <h2 id="vault-ladder">The ladder</h2>
        <p>
          Every night the world survives, Cynic puts money into the Vault. The longer the streak, the more each night pays. Each{" "}
          {CYCLE_LENGTH_DAYS}-day cycle starts a fresh streak.
        </p>
        <Ladder rows={ladder} />
        <p>A broken day adds nothing. Money added to the Vault is never taken out.</p>
      </section>
      <section className={styles.section} aria-labelledby="vault-deposits">
        <h2 id="vault-deposits">{vault.cycle ? `This cycle: ${dollars(vault.totalCents)}` : "This cycle"}</h2>
        <Deposits vault={vault} />
      </section>
      <section className={styles.section} aria-labelledby="vault-donations">
        <h2 id="vault-donations">Where it goes</h2>
        <p>
          When a cycle ends, the community votes on social media for a charity, and the full Vault is donated to it. The receipt is
          posted here.
        </p>
        {vault.cycle?.charityName && <p>This cycle&apos;s Vault goes to {vault.cycle.charityName}.</p>}
        <Donations donations={donations} />
      </section>
      <section className={styles.section} aria-labelledby="vault-funding">
        <h2 id="vault-funding">Who pays</h2>
        <p>{VAULT_FUNDING_STATEMENT}</p>
      </section>
    </>
  );
}
