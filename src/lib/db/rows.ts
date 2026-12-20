import { shown } from "./numeric";

/** Reads a column holding one of `allowed`; throws "Expected <what>, got <value>" otherwise. */
export function dbOneOf<const T extends readonly (string | null)[]>(value: unknown, allowed: T, what: string): T[number] {
  if (allowed.includes(value as T[number])) return value as T[number];
  throw new Error(`Expected ${what}, got ${shown(value)}`);
}

type Reply<T> = { data: T; error: null } | { data: null; error: { message: string } };

/** A query's data, or a throw of "<label> failed: <database message>". */
export function dataOrThrow<T>(reply: Reply<T>, label: string): T {
  if (reply.error) throw new Error(`${label} failed: ${reply.error.message}`);
  return reply.data;
}
