/**
 * Cycles (DESIGN.md "The Vault"; T286): back-to-back 60-day runs from Jan 1, 2027, each with a
 * fresh streak. prepare_next_cycle in the database uses the same length; change both together.
 */
export const CYCLE_LENGTH_DAYS = 60;
export const FIRST_CYCLE_START = "2027-01-01";
