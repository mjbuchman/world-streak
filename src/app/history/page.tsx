import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { HistoryTable } from "@/components/HistoryTable";
import { RecordsPanel } from "@/components/RecordsPanel";
import { PageShell } from "@/components/ui/PageShell";
import { readRecords } from "@/lib/streak/records";
import { historyPageParam, readHistory } from "@/lib/streak/streak";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Every day" };

/**
 * Every closed game day, newest first, 30 to a page; page 1 opens with the crowd's records (T330).
 * A page past the last is a 404. The records read day counters, which only the service role can.
 */
export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const page = historyPageParam((await searchParams).page);
  const [history, records] = await Promise.all([
    readHistory(await createSupabaseServerClient(), page),
    page === 1 ? readRecords(createSupabaseAdminClient()) : null,
  ]);
  if (!history || page > history.pageCount) notFound();
  return (
    <PageShell title="Every day" backHref="/">
      {records && <RecordsPanel records={records} />}
      <HistoryTable history={history} />
      <AdSlot name="history" />
    </PageShell>
  );
}
