import { siteConfig } from "@/config/site";

/**
 * Mock data for the website demos. Nothing here connects to macOS services:
 * every interaction on the site is simulated locally in the browser.
 */

export type ArtId = "a1" | "a2" | "a3";

export interface Track {
  title: string;
  artist: string;
  duration: number;
  art: ArtId;
}

export const TRACKS: Track[] = [
  { title: "Paper Lanterns", artist: "Mira Okafor", duration: 214, art: "a1" },
  { title: "Low Tide Static", artist: "The Northbound", duration: 187, art: "a2" },
  { title: "Glasshouse", artist: "Iris & Vale", duration: 242, art: "a3" },
];

export type FileKind = "pdf" | "img" | "key" | "zip";

export interface DemoFile {
  id: string;
  name: string;
  kind: FileKind;
  inTray: boolean;
}

export const INITIAL_FILES: DemoFile[] = [
  { id: "f1", name: "Brief_v3.pdf", kind: "pdf", inTray: false },
  { id: "f2", name: "Moodboard.png", kind: "img", inTray: true },
  { id: "f3", name: "Q4 Plan.key", kind: "key", inTray: false },
  { id: "f4", name: "Assets.zip", kind: "zip", inTray: false },
];

export type FeatureId =
  | "music"
  | "shelf"
  | "cloud"
  | "send"
  | "calendar"
  | "focus"
  | "notes"
  | "live"
  | "wellness"
  | "calc"
  | "inbox"
  | "scores"
  | "clipboard"
  | "system"
  | "health"
  | "all"
  | "assistant";

export interface Feature {
  id: FeatureId;
  label: string;
  kicker: string;
  title: string;
  body: string;
  stage: string;
  /** What changed in 1.1. */
  next?: string;
  experimental?: boolean;
  development?: boolean;
}

export const FEATURES: Feature[] = [
  {
    id: "music",
    label: "Music",
    kicker: "Now Playing",
    title: "Your soundtrack, always within reach.",
    body: "Apple Music and Spotify, with an optional real spectrum visualiser. Skip, pause or scrub without leaving the window you're working in.",
    stage: "bg-lavender",
  },
  {
    id: "shelf",
    label: "File Shelf",
    kicker: "File Shelf",
    title: "Drop it here. Pick it up anywhere.",
    body: "Park files at the top of your screen and drag them out wherever they're needed. Quick Look, copy path, reveal in Finder. Watch folders like Downloads so finished downloads appear on their own; partial downloads are ignored and originals are never touched.",
    stage: "bg-mint",
    next: "TopShelf opens on the Shelf by default, ⌘-drag any file anywhere to add it, and folders and apps drag back out too.",
  },
  {
    id: "cloud",
    label: "Cloud Save",
    kicker: "Cloud Save",
    title: "One shortcut. A copy in two places.",
    body: "Send a Finder selection, a copied file or a file you’re dragging to your local Shelf and the TopShelf folder in Google Drive or OneDrive. Uploads run in the background, and files stay on the Shelf while a retry is pending.",
    stage: "bg-[#E6E9FF]",
    development: true,
  },
  {
    id: "send",
    label: "Send Securely",
    kicker: "Send Securely · powered by OnePeek",
    title: "Send a private link that expires.",
    body: "Share a file, screenshot, text or clipboard content with end-to-end encryption. Set an expiry, a view limit or a passphrase, and revoke a link from My Shares.",
    stage: "bg-[#E4F4F7]",
  },
  {
    id: "calendar",
    label: "Calendar",
    kicker: "Calendar & meetings",
    title: "Your next meeting, minus the searching.",
    body: "A live countdown to your next event, with one-click join for Zoom, Meet, Teams, Webex and FaceTime. Read-only.",
    stage: "bg-peach",
  },
  {
    id: "focus",
    label: "Timers",
    kicker: "Timers & focus",
    title: "A little focus goes a long way.",
    body: "Stopwatch, countdowns and Pomodoro at the top of your screen, keeping exact time even across sleep.",
    stage: "bg-[#F2F2F0]",
  },
  {
    id: "notes",
    label: "Notes",
    kicker: "Quick Notes",
    title: "Catch a thought before it's gone.",
    body: "Jot something down without switching apps. Quick notes are saved on your Mac, with optional iCloud sync in builds signed for iCloud.",
    stage: "bg-sand",
  },
  {
    id: "live",
    label: "Live activities",
    kicker: "Live activities",
    title: "Stay in the know without switching windows.",
    body: "Battery, connected devices and background tasks show up quietly, queued so they never overlap, then step aside.",
    stage: "bg-[#1C1C1E]",
  },
  {
    id: "wellness",
    label: "Wellness",
    kicker: "Wellness reminders",
    title: "Gentle nudges, beautifully animated.",
    body: "Posture, drink water with an 8-glass tracker, eye rest (20-20-20), blink, stretch, stand up, breathe, medicine and your own reminders, with intervals, active hours and weekdays only. Each has a glossy 3D icon that comes alive, and TopShelf blinks until you tap Done or Snooze.",
    stage: "bg-[#FDEFF4]",
  },
  {
    id: "calc",
    label: "Calculator",
    kicker: "Calculator",
    title: "Everyday math and business calculations.",
    body: "Try the web calculator with rolling digits, history, and presets for tax, discounts, margin, markup, and break-even.",
    stage: "calc-stage-yellow",
  },
  {
    id: "inbox",
    label: "Inbox",
    kicker: "Inbox · opt-in",
    title: "Only the counts that matter.",
    body: "Your Mail unread count for each account, from any account added to Mail, plus your WhatsApp unread count. When a count goes up, TopShelf tells you.",
    stage: "bg-[#EAF1FF]",
  },
  {
    id: "scores",
    label: "Live Scores",
    kicker: "Live Scores · opt-in",
    title: "The match, at a glance.",
    body: "Cricket, football, NBA and NFL. Pick favourite teams: the score slides in every few minutes, and goals, wickets and results are announced instantly.",
    stage: "bg-mint",
  },
  {
    id: "clipboard",
    label: "Clipboard",
    kicker: "Clipboard · opt-in",
    title: "Everything you copied. Nothing you shouldn't.",
    body: "Text and image history that never records passwords, password-manager copies or anything that looks like a key, token or card number. Local only.",
    stage: "bg-[#EEEDF6]",
    next: "Favourites and filters, rich text with copy as plain text, verification codes deleted after two minutes, ↑↓ ↩ and drag out, and AI actions on text.",
  },
  {
    id: "system",
    label: "System",
    kicker: "System",
    title: "Your Mac, at a glance.",
    body: "Battery, CPU, memory, network, Bluetooth, and when your mic or camera is in use.",
    stage: "bg-[#F2F2F0]",
  },
  {
    id: "health",
    label: "Device Health",
    kicker: "Device Health · beta",
    title: "See what needs attention before it runs out.",
    body: "Get a heads-up when your Mac battery or storage runs low, or when a supported accessory reports a low battery or disconnects. Set thresholds, quiet hours and a snooze that fit your day.",
    stage: "bg-[#F7EAD9]",
    development: true,
  },
  {
    id: "all",
    label: "All & quick actions",
    kicker: "Pinned modules",
    title: "Pin what you use. Find everything else.",
    body: "Pin up to eight modules to the tab bar. Find the rest in All, alongside quick actions for a break, a 25-minute focus timer, logging water, a screenshot or a new note. Keep favourite apps and links in the Launcher.",
    stage: "bg-sand",
  },
  {
    id: "assistant",
    label: "Assistant",
    kicker: "Assistant · optional",
    title: "Ask, summarise or rewrite.",
    body: "With Claude, any OpenAI-compatible endpoint or a local Ollama model. Keys are stored in the macOS Keychain, and requests go out only when you start one.",
    stage: "bg-lavender",
  },
];

export const MAC_HIGHLIGHTS = [
  { title: "100% Swift, SwiftUI & AppKit", body: "Native to the Mac, with zero third-party dependencies." },
  { title: "Lines up with the camera", body: "Sits exactly around the camera housing on MacBooks." },
  { title: "Works on every Mac", body: "Draws its own bar on an iMac, Mac mini or external display." },
  { title: "Never steals focus", body: "Hover to expand after 0.18 s; the app you're in stays active." },
  { title: "Springs, not slides", body: "Physical motion that respects Reduce Motion." },
  { title: "Hides in full screen", body: "Full-screen apps get the whole display." },
  { title: `A ${siteConfig.release.size} download`, body: "A universal binary for Apple silicon and Intel." },
  { title: "macOS 14 Sonoma or later", body: "Liquid Glass on macOS 26 and later." },
];

export interface Faq {
  q: string;
  a: string;
  /** Answer still needs confirming against the shipped product. */
  toConfirm?: boolean;
}

export const FAQS: Faq[] = [
  {
    q: "What is TopShelf?",
    a: "TopShelf is a Mac app that turns the dark strip around your MacBook's camera into a calm, glanceable home for music, files, meetings, timers and more, and reminds you to take healthy breaks. Move your pointer to the top of the screen to open it; move away and it tucks itself back.",
  },
  {
    q: "Do I need a MacBook with a camera housing?",
    a: "No. On MacBooks with a camera housing at the top of the screen, TopShelf lines up with it exactly. On an iMac, Mac mini or an external display, it draws its own bar at the top centre of the menu bar.",
  },
  {
    q: "Which versions of macOS are supported?",
    a: "macOS 14 Sonoma or later, on Apple silicon or Intel. The Glass theme uses Liquid Glass on macOS 26 and later.",
  },
  {
    q: "Which music players work?",
    a: "Apple Music and Spotify.",
  },
  {
    q: "Will a break interrupt a call or a video?",
    a: "No. Smart Pause holds breaks during calls, video, full-screen apps and focus apps you choose, and waits while you type or drag. Only active screen time counts, and stepping away counts as a break.",
  },
  {
    q: "Can I skip a break?",
    a: "That's up to you. Casual always lets you skip or postpone. Balanced unlocks Skip after 5 seconds, and postponing is always possible. Hardcore has no skip or postpone, only an emergency press-and-hold exit.",
  },
  {
    q: "Will it get in the way?",
    a: "TopShelf never steals focus from the app you're in, and it hides itself in full-screen apps. Hover opens it after a short delay you can adjust.",
  },
  {
    q: "Why does TopShelf drop down when an alarm goes off?",
    a: "That's the Celebration alert, new in 1.1: a short stinger with a headline like TIME'S UP! or MEETING!, then the details. Prefer something calmer? Choose Colour flash or None in Settings › Appearance › Alert animation. With Reduce Motion it's a short fade.",
  },
  {
    q: "What does Inbox read from Mail?",
    a: "Inbox is off by default. The public preview reads unread counts while Mail is running. Development builds can use the local Mail index to show the sender, subject and time of recent messages.",
  },
  {
    q: "Will TopShelf slow down Mail?",
    a: "No. It only reads unread counts, about once a minute while Mail is running, and never opens Mail. Asking Mail for the messages themselves makes it load the whole mailbox and freeze on big inboxes, so TopShelf doesn't.",
  },
  {
    q: "What does the WhatsApp integration show?",
    a: "Your WhatsApp unread count.",
  },
  {
    q: "Does the clipboard keep my one-time codes?",
    a: "From 1.1, for two minutes, then they're deleted automatically. You can also choose never to record them. Passwords and anything that looks like a key, token or card number are never recorded.",
  },
  {
    q: "Do Live Scores need an account?",
    a: "No. Live Scores is off until you turn it on, and then it only fetches scores for the competitions you follow.",
  },
  {
    q: "How do I stop it opening at login?",
    a: "From 1.1, TopShelf starts at login by default. Turn it off in Settings › General (or System Settings › Login Items) and it stays off.",
  },
  {
    q: "How much does TopShelf cost?",
    a: `${siteConfig.offers.lifetime.price} (US dollars), once. There's no subscription: one lifetime licence covers ${siteConfig.offers.licenceDevices} and includes ${siteConfig.offers.updateTerms}.`,
  },
  {
    q: "Is there a free trial?",
    a: `Yes. Try every feature free for ${siteConfig.offers.trial.length}, with no card and no sign-up. Keep it afterwards for ${siteConfig.offers.lifetime.price}, once.`,
  },
  {
    q: "How many Macs can I use it on?",
    a: `One licence covers ${siteConfig.offers.licenceDevices}.`,
  },
  {
    q: "Are updates included?",
    a: "Yes: every 1.x update is free with your licence.",
  },
  {
    q: "What's the keyboard shortcut to open TopShelf?",
    a: "Control-Option-N (⌃⌥N) opens and closes it. ⌃⌥V opens clipboard history, ⌃⌥T starts a quick note and ⌃⌥D opens the dashboard. You can change any of them in Settings.",
  },
  {
    q: "When is 1.1 out?",
    a: "The current 1.1 preview includes the redesigned calculator, Sense, Send Securely, Breaks and Celebration alerts. Cloud Save and Device Health are in development builds, and you can try simulations of both on this site.",
  },
  {
    q: "Does Sense record me?",
    a: "Sense is off by default and asks for camera access after you enable the module, review its explanation and press Start. It analyses and discards frames in memory. Your blink and head-orientation summaries, check-ins and reminders stay on your Mac in a JSON file you can export or delete. The camera light stays on during a session.",
  },
  {
    q: "Is the Sense pulse reading medical?",
    a: "No. TopShelf is wellness software, not a medical device. The pulse estimate is experimental: it reads tiny colour changes in the skin through the webcam, fails with movement, poor lighting and some cameras, has not been validated against reference instruments, and is not a heart-rate monitor. It is labelled experimental and shows nothing rather than a guess when the signal is poor.",
  },
  {
    q: "How do I install it?",
    a: "Download the disk image, open it and drag TopShelf into Applications. Then open TopShelf and move your pointer to the top of the screen.",
  },
];

export const CUSTOMISER = {
  defaults: {
    appearance: "dark" as "dark" | "light",
    size: "expanded" as "compact" | "expanded",
    material: "solid" as "solid" | "graphite" | "frosted",
    layout: "a" as "a" | "b" | "c",
    accent: "#5468FF",
  },
  accents: [
    { hex: "#5468FF", name: "Electric blue" },
    { hex: "#8B6CFF", name: "Lavender" },
    { hex: "#2BB389", name: "Mint" },
    { hex: "#F08A5D", name: "Peach" },
    { hex: "#8E8E93", name: "Graphite" },
  ],
  layouts: [
    { id: "a", label: "Music + Calendar", widgets: ["music", "calendar"] },
    { id: "b", label: "Calendar + Focus", widgets: ["calendar", "focus"] },
    { id: "c", label: "Shelf + Music", widgets: ["shelf", "music"] },
  ],
} as const;
