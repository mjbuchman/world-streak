// The public endpoints' own cache (T48, reused by the Vault in T287): a traffic spike that gets
// past the CDN still costs one database read per window, and a database outage still shows the
// last good reading for a while.
import { METER_STALE_MAX_SECONDS } from "@/config/meter";
import { type MeterBody, meterCacheSeconds, meterOutOfDateAt } from "./meter";

export type CachedAnswer<T> = { body: T; stale: boolean };
export type MeterAnswer = CachedAnswer<MeterBody>;

type Good<T> = { body: T; readAt: number; freshUntil: number };

type ReadCacheOptions<T> = {
  read: () => Promise<T>;
  now: () => Date;
  /** How long a CDN may keep `body` read at `now`; it already keeps clear of `outOfDateAt`. */
  freshSeconds: (body: T, now: Date) => number;
  /** When `body` no longer describes the present (a stale copy is never served after it). */
  outOfDateAt: (body: T) => Date;
  /** Logged with the error when a read fails. */
  failure: string;
};

/**
 * A cache with at most one read in flight. A good reading is reused for `freshSeconds`. When a
 * read fails, the last good reading is served as stale for up to METER_STALE_MAX_SECONDS after it
 * was read, but never once it is out of date; otherwise the answer is null (the endpoint's 503).
 */
export function createReadCache<T>({ read, now, freshSeconds, outOfDateAt, failure }: ReadCacheOptions<T>) {
  let good: Good<T> | null = null;
  let inFlight: Promise<CachedAnswer<T> | null> | null = null;

  const staleOrNothing = (at: number): CachedAnswer<T> | null => {
    if (!good || at - good.readAt > METER_STALE_MAX_SECONDS * 1000 || at >= outOfDateAt(good.body).getTime()) return null;
    return { body: good.body, stale: true };
  };

  const refresh = async (): Promise<CachedAnswer<T> | null> => {
    try {
      const body = await read();
      const readAt = now();
      good = { body, readAt: readAt.getTime(), freshUntil: readAt.getTime() + freshSeconds(body, readAt) * 1000 };
      return { body, stale: false };
    } catch (error) {
      console.error(failure, error);
      return staleOrNothing(now().getTime());
    }
  };

  return {
    async get(): Promise<CachedAnswer<T> | null> {
      if (good && now().getTime() < good.freshUntil) return { body: good.body, stale: false };
      // Cleared once the stored promise settles, so even a read that throws before its first
      // await (a missing key) cannot leave a finished read standing as the one in flight.
      inFlight ??= refresh().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}

/** The meter's cache: fresh for `meterCacheSeconds`, out of date at the hidden window or the deadline. */
export function createMeterCache({ read, now }: { read: () => Promise<MeterBody>; now: () => Date }) {
  return createReadCache({ read, now, freshSeconds: meterCacheSeconds, outOfDateAt: meterOutOfDateAt, failure: "Reading the meter failed" });
}
