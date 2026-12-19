// Money as the pages show it. The prize-cycle lines and reader went with the hidden PrizeCycle
// panel (T324); the cycle rules themselves live in the cycle migrations.

/** "$200", or "$200.50" when there are cents. */
export function dollars(cents: number): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
