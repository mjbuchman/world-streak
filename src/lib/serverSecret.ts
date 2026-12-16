/** The server secrets that sign player cookies and salt IP hashes (T293, T294). */
export type ServerSecretName = "PLAYER_COOKIE_SECRET" | "IP_HASH_SALT";

/**
 * A server secret from the environment. Production refuses to run without it (fails closed);
 * elsewhere a fixed development value keeps local setup to one step (docs/DECISIONS.md, T293).
 */
export function serverSecret(name: ServerSecretName): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error(`${name} is not set`);
  return `development-only-${name}`;
}
