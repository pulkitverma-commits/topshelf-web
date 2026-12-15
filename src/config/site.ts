/**
 * TopShelf site configuration.
 *
 * Every product fact shown on the website comes from this file. Values wrapped in
 * square brackets (e.g. "[TRIAL LENGTH]") are unconfirmed placeholders: the site
 * renders them with a dashed underline so they are easy to spot before launch.
 * Replace them with verified details and the styling disappears automatically.
 */
import latestBuild from "./latest-build.json";

/**
 * The newest app build on the site. Written by `scripts/publish-build.sh` in the app repo
 * (yuzu-store/Notch) after every build, together with the DMG in `public/downloads/`.
 * Don't edit by hand; publish a build instead.
 */
export { latestBuild };

export const siteConfig = {
  name: "TopShelf",
  /** Production origin, used for canonical URLs, Open Graph and the sitemap. */
  url: "https://gettopshelf.co",
  company: "MacLily Inc",
  email: "vibe@gettopshelf.co",
  tagline: "A little space. A lot more magic.",
  description:
    "TopShelf turns the top of your Mac's screen into a calm home for music, files, meetings, timers and healthy break reminders. Native, private, free to try.",

  links: {
    download: latestBuild.file,
    downloadPage: "/download",
    dmg: latestBuild.file,
    dmgStable: "/downloads/TopShelf-1.0.0.dmg",
    support: "/support",
    privacy: "/privacy",
    terms: "/terms",
  },

  release: {
    version: latestBuild.version,
    build: latestBuild.build,
    bundleBuild: latestBuild.bundleBuild,
    size: latestBuild.size,
    stableVersion: "1.0.0",
    stableSize: "2.9 MB",
    sha256: latestBuild.sha256,
    stableSha256: "8578a16d46d0b5b8aed8f7e53aee674159cd8f0aa1e44dcc61d53a4991711f8f",
  },

  requirements: {
    minMacOS: "14 Sonoma",
    systemRequirementsLabel: "macOS 14 Sonoma or later · Apple silicon & Intel",
  },

  /** Pricing for the account-based plan. The current download is a free preview. */
  offers: {
    trial: { length: "3 days", days: 3 },
    monthly: { price: "$0.50", amount: 0.50, currency: "USD" },
  },

  /** Feature flags for the marketing site. */
  flags: {
    /** Shows the AI workspace tab, always labelled as an experimental concept. */
    aiWorkspace: true,
    /** Which hero headline to use: "favourite" or "uptop". */
    heroVariant: "favourite" as "favourite" | "uptop",
  },

  /** The app's default "Expand / collapse" shortcut (KeyCombo.defaults in the app source). */
  shortcut: { keys: ["⌃", "⌥", "N"], names: ["Control", "Option", "N"] },
} as const;

export type SiteConfig = typeof siteConfig;

export const planSummary = `${siteConfig.offers.trial.days}-day free trial per account, then ${siteConfig.offers.monthly.price}/month`;
