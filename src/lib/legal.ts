// Bare-bones privacy policy and terms of use (T279, rewritten for anonymous play in T303), drafted
// from what the app actually does so a legal reviewer has something accurate to start from.
import type { RulesSection } from "@/lib/rules";

export function privacySections(contactEmail: string): RulesSection[] {
  return [
    {
      heading: "What we collect",
      paragraphs: [
        "An anonymous player cookie: a random ID, signed so it cannot be forged, that links your games to each other. It holds nothing about who you are.",
        "Your games: the moves you make, your scores and your results.",
        "Your IP address, only in scrambled (hashed) form, stored with each game day's games to limit how many players one connection can count in a day.",
        "If you are the site's admin, the email address you sign in with.",
      ],
    },
    {
      heading: "What we do not collect",
      paragraphs: [
        "Players have no accounts. We do not ask for your name, email address, date of birth or where you live.",
      ],
    },
    {
      heading: "Why we use it",
      paragraphs: [
        "To run the game, score your games, count each day's result, detect cheating and abuse, and keep the site secure. We do not sell your data.",
      ],
    },
    {
      heading: "Who else handles it",
      paragraphs: [
        "Supabase stores the database and handles the admin sign-in. Vercel hosts the site. Cloudflare Turnstile checks that the day's first counted game comes from a person. Google AdSense shows ads and may use its own cookies to choose them.",
      ],
    },
    {
      heading: "Cookies",
      paragraphs: [
        "We use the anonymous player cookie, which lasts a year, and a sign-in cookie for the admin only. Cloudflare Turnstile and Google AdSense may set their own cookies.",
      ],
    },
    {
      heading: "Keeping and deleting your data",
      paragraphs: [
        `Clearing your cookies stops new games being linked to your old ones. To have your past games removed, email ${contactEmail}.`,
      ],
    },
    {
      heading: "Children",
      paragraphs: ["The game is meant for adults and is not directed at children."],
    },
    contactSection(contactEmail),
  ];
}

export function termsSections(contactEmail: string): RulesSection[] {
  return [
    {
      heading: "Agreeing to these terms",
      paragraphs: ["By playing Cynic's World Streak, you agree to these terms."],
    },
    {
      heading: "A free game",
      paragraphs: ["The game is free to play. Nothing is sold and nothing needs to be bought."],
    },
    {
      heading: "The Vault",
      paragraphs: [
        "The Vault is a donation funded by the owner, not a contest: nothing can be won, by you or anyone else. At the end of each cycle the Vault goes to charity.",
        "The site's ad revenue is kept separate and never adds to or affects the Vault.",
      ],
    },
    {
      heading: "Fair play",
      paragraphs: [
        "Play yourself, by hand. Scripts, bots, playing as several players or tampering with the game or site are not allowed. We may discard games that break these terms.",
      ],
    },
    {
      heading: "The service",
      paragraphs: [
        "The game is provided as is. It may change, pause or stop at any time, and we are not liable for lost games, outages or errors beyond what the law requires.",
      ],
    },
    {
      heading: "Changes",
      paragraphs: ["We may update these terms. If you keep playing after an update, you accept the new terms."],
    },
    contactSection(contactEmail),
  ];
}

function contactSection(contactEmail: string): RulesSection {
  return { heading: "Contact", paragraphs: [`Questions: ${contactEmail}.`] };
}
