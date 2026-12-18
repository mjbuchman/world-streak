/**
 * Cynic's lines (T283; docs/DESIGN.md, "Cynic and the brand"): dry, condescending and grudging,
 * written for adults. He never praises a failure, so deliberate failing earns nothing (design
 * principle 3). Edit freely: a test keeps each line short, plain and free of em dashes and emoji.
 */
export const CYNIC_LINES = {
  /** The home page's greeting. */
  firstVisit: "I'm betting the world can't hold a streak together. Every day it does, I pay. Prove me wrong, if you can.",
  /** After a survived day. */
  survived: "The world survived. I paid. Don't get used to it.",
  /** After the streak broke. */
  broken: "The streak broke, as I said it would. The Vault keeps what it has. I keep the rest.",
  /** When tonight's pass rate is near the line. */
  closeCall: "Close tonight. I can almost hear it snap.",
  /** Beside tonight's stake in the Vault panel. */
  stake: "Tonight's money is on the table. I fully expect to keep it.",
  /** When the nightly deposit goes into the Vault. */
  deposit: "Deposited. Under protest.",
  /** On /play for a visitor this browser has no day for yet (new, or the cookie was cleared). */
  freshDay: "A fresh face. Three games, and I doubt you'll win two.",
  /** Under a player's passed day. */
  playerPassed: "You passed. One of you had to.",
  /** Under a player's failed day. */
  playerFailed: "Two losses. The world will have to manage without you today.",
  /** On a page that does not exist (T319). */
  notFound: "Nothing here. You went looking anyway, which tells me everything.",
  /** When a page fails to load (T319). */
  pageError: "Something broke, and for once it wasn't the streak. Try again.",
} as const;

/** The home page's red banner (T311): the two headline lines, the page's h1, and the line under them. */
export const HERO = {
  fail: "Humanity will fail.",
  dare: "Prove me wrong.",
  subtitle: "Every day the world holds its streak, Cynic pays into the Vault.",
} as const;
