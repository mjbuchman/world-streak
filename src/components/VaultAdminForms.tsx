"use client";

import { useActionState } from "react";
import { recordDonationAction, saveVaultLadderAction, setCycleCharityAction } from "@/app/admin/actions";
import { TextInput } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/FormParts";
import type { EditState } from "@/lib/adminForm";
import type { LadderStep } from "@/lib/vault";
import styles from "./VaultAdminForms.module.css";

type Action = (previous: EditState | null, form: FormData) => Promise<EditState>;

/** Blank rows under the ladder, for adding steps. */
export const SPARE_LADDER_ROWS = 2;

function Status({ state }: { state: EditState | null }) {
  if (!state) return null;
  return (
    <p role="status" className={state.ok ? styles.saved : styles.refused}>
      {state.message}
    </p>
  );
}

function useSave(action: Action) {
  return useActionState<EditState | null, FormData>(action, null);
}

/** A labelled text input; ids carry the cycle so several forms can share one page. */
function Input({ id, name, label, ...rest }: { id: string; name: string; label: string; defaultValue?: string; placeholder?: string; maxLength?: number }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <TextInput id={id} name={name} {...rest} />
    </div>
  );
}

/** The whole ladder in one form (T290): clear a row to remove its step, fill a blank one to add one. */
export function VaultLadderForm({ ladder }: { ladder: LadderStep[] }) {
  const [state, formAction, pending] = useSave(saveVaultLadderAction);
  const rows = [...ladder.map((step) => [String(step.fromStreakDay), String(step.amountCents)]), ...Array.from({ length: SPARE_LADDER_ROWS }, () => ["", ""])];
  return (
    <form action={formAction} className={styles.form}>
      {rows.map(([day, cents], i) => (
        <div key={i} className={styles.row}>
          <Input id={`day-${i}`} name={`day-${i}`} label={`Step ${i + 1}: from streak day`} defaultValue={day} />
          <Input id={`cents-${i}`} name={`cents-${i}`} label={`Step ${i + 1}: cents per survived day`} defaultValue={cents} />
        </div>
      ))}
      <p className={styles.hint}>Amounts are in cents (200 is $2). Day 1 needs a step. Deposits already made keep their amounts.</p>
      <SubmitButton pending={pending} label="Save ladder" />
      <Status state={state} />
    </form>
  );
}

/** A cycle's charity and note (T291), editable until its donation is recorded. */
export function CycleCharityForm({ cycle, name, note }: { cycle: number; name: string | null; note: string | null }) {
  const [state, formAction, pending] = useSave(setCycleCharityAction);
  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="cycle" value={cycle} />
      <Input id={`charity-${cycle}`} name="charity" label="Charity" defaultValue={name ?? ""} maxLength={200} />
      <Input id={`note-${cycle}`} name="note" label="Note (optional)" defaultValue={note ?? ""} maxLength={1000} />
      <SubmitButton pending={pending} label={`Save cycle ${cycle}'s charity`} />
      <Status state={state} />
    </form>
  );
}

/** Records a finished cycle's donation once (T291). The amount starts at the cycle's Vault total. */
export function DonationForm({ cycle, totalDollars }: { cycle: number; totalDollars: string }) {
  const [state, formAction, pending] = useSave(recordDonationAction);
  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="cycle" value={cycle} />
      <Input id={`donated-${cycle}`} name="donatedOn" label="Donated on (YYYY-MM-DD)" placeholder="2027-03-15" />
      <Input id={`amount-${cycle}`} name="amount" label="Amount in dollars" defaultValue={totalDollars} />
      <Input id={`receipt-${cycle}`} name="receipt" label="Receipt link (https)" placeholder="https://" />
      <p className={styles.hint}>A donation is final once recorded.</p>
      <SubmitButton pending={pending} label={`Record cycle ${cycle}'s donation`} />
      <Status state={state} />
    </form>
  );
}
