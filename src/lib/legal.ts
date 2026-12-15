// Bare-bones privacy policy and terms of use (T279), drafted from what the app actually does so a
// legal reviewer has something accurate to start from. Google needs both URLs to publish the
// sign-in consent screen. The operator is the rules' sponsor until the owner says otherwise.
import type { Sponsor } from "@/config/sponsor";
import type { RulesSection } from "@/lib/rules";

export function privacySections(operator: Sponsor): RulesSection[] {
  return [
    {
      heading: "What we collect",
      paragraphs: [
        "Your email address and password, or your Google account's email address if you sign in with Google. We never see your Google password.",
        "Your date of birth and country, to check that you can enter the prize draw.",
        "Your game attempts: the moves you make, your scores and results, and your prize draw entries.",
        "Your IP address, briefly, to limit how often sign-up and sign-in can be tried. Email addresses used for this are stored only in scrambled (hashed) form.",
      ],
    },
    {
      heading: "Why we use it",
      paragraphs: [
        "To run your account and the game, check eligibility, score your attempts, detect cheating, draw and contact a winner, and keep the site secure. We do not sell your data.",
      ],
    },
    {
      heading: "Who else handles it",
      paragraphs: [
        "Supabase stores the database and handles sign-in. Vercel hosts the site. Google handles Google sign-in. Cloudflare Turnstile may check that sign-ups come from a person. If the site shows ads, Google AdSense may use cookies to choose them.",
      ],
    },
    {
      heading: "Cookies",
      paragraphs: ["We use cookies to keep you signed in. Ad cookies apply only if ads are shown."],
    },
    {
      heading: "Keeping and deleting your data",
      paragraphs: [
        `We keep your data while your account exists and as long as needed for the prize draw records. To delete your account and its data, email ${operator.email}.`,
      ],
    },
    {
      heading: "Children",
      paragraphs: ["The game is not meant for children, and accounts are only for people old enough to enter the prize draw."],
    },
    {
      heading: "Contact",
      paragraphs: [`${operator.name}, ${operator.address}. Email: ${operator.email}.`],
    },
  ];
}

export function termsSections(operator: Sponsor): RulesSection[] {
  return [
    {
      heading: "Agreeing to these terms",
      paragraphs: [
        `World Streak is run by ${operator.name}. By creating an account or playing, you agree to these terms and to the official rules, which govern the prize draw.`,
      ],
    },
    {
      heading: "Your account",
      paragraphs: [
        "One account per person. Give true details about your age and country, and keep your sign-in private.",
      ],
    },
    {
      heading: "Fair play",
      paragraphs: [
        "Play yourself, by hand. Scripts, bots, extra accounts or tampering with the game or site are not allowed. We may remove entries or close accounts that break these terms.",
      ],
    },
    {
      heading: "The service",
      paragraphs: [
        "The game is provided as is. It may change, pause or stop at any time, and we are not liable for lost attempts, outages or errors beyond what the law requires.",
      ],
    },
    {
      heading: "Changes",
      paragraphs: ["We may update these terms. If you keep playing after an update, you accept the new terms."],
    },
    {
      heading: "Contact",
      paragraphs: [`${operator.name}, ${operator.address}. Email: ${operator.email}.`],
    },
  ];
}
