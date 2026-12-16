"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, BatteryCharging, Bell, Calculator, Check, Clipboard, CloudUpload, FileText, Folder, Home, Lock, Mail, Music, RotateCcw, Search, Sun, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/motion-primitives";

const areas = [
  { id: "shelf", label: "Home & Shelf", icon: Folder, heading: "Everything close at hand.",
    detail: "Type on Home to find TopShelf apps, files, people and actions. Scroll through square file and clipboard tiles on the left, see connected-device batteries in the middle, and keep four pinned apps on the right." },
  { id: "community", label: "Community", icon: Users, heading: "Find the people who are here.",
    detail: "Sign in with Google to find online members by username or name, or by email when they opt in. Send a message, a clipboard item or a small file, or open a one-to-one chat." },
  { id: "chat", label: "Chat Securely", icon: Lock, heading: "A quiet place to talk one-to-one.",
    detail: "Open an encrypted OnePeek chat right inside the island. Invite one other person and keep the conversation in the same window." },
  { id: "alerts", label: "Alerts & weather", icon: Bell, heading: "Give alerts their own motion.",
    detail: "Pick from ten animations and replay them in Settings. Get weather and air-quality alerts from OpenWeather every six hours while TopShelf is running. Detect your city automatically or enter it in Settings without an API key." },
  { id: "mail", label: "Inbox", icon: Mail, heading: "One email at a time.",
    detail: "Choose a mail account and scroll through recent messages, newest first. Open the message you picked inside TopShelf. Windows uses classic Outlook, while Mac uses Apple Mail." },
  { id: "calculator", label: "Calculator", icon: Calculator, heading: "Undo that last key.",
    detail: "Go back a step after a mistype and recall your earlier calculations. It fits inside the same island." },
  { id: "cloud", label: "Cloud Save", icon: CloudUpload, heading: "Save here and in your drive.",
    detail: "Sign into Google Drive or OneDrive. Your shortcut saves a local copy and queues a copy in the TopShelf folder in your drive. Find Cloud Save in All Apps." },
  { id: "power", label: "Power & control", icon: BatteryCharging, heading: "Keep your setup in view.",
    detail: "See the battery percentages of connected devices in the middle of the Shelf. The compact island still rotates through supported readings every ten minutes. Hover magnification is on by default and can be turned off." },
] as const;

type Area = typeof areas[number]["id"];
const effects = [
  "Aurora", "Comet", "Ripple", "Prism", "Radar", "Fireworks", "Orbit", "Shutter", "Spotlight", "Circuit",
] as const;

const styleButton = "rounded-lg border border-white/15 bg-white/8 px-3 py-2 text-xs font-medium text-white hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b7a8ff] aria-pressed:border-[#b7a8ff] aria-pressed:bg-[#b7a8ff]/24";
const fieldStyle = "min-w-0 w-full rounded-lg border border-white/20 bg-black/40 px-3 py-2.5 text-sm text-white placeholder:text-white/55 focus:border-[#b7a8ff] focus:outline-none";

function ShelfDemo() {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const items = [{ label: "Project brief.pdf", icon: FileText }, { label: "Meeting notes", icon: Clipboard }, { label: "Calculator", icon: Calculator },
    { label: "Budget.xlsx", icon: FileText }, { label: "Now Playing", icon: Music }, { label: "Research notes", icon: Clipboard },
    { label: "Design handoff.pdf", icon: FileText }, { label: "Inbox", icon: Mail }, { label: "Community", icon: Users }];
  return (
    <>
      <label className="flex items-center gap-2 rounded-lg border border-white/20 bg-black/40 px-3">
        <Search className="size-4 text-[#c8bfff]" aria-hidden="true" />
        <input className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-white/55" aria-label="Search sample TopShelf items" placeholder="Search the sample Shelf" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="mt-3 grid grid-cols-1 items-start gap-3 min-[460px]:grid-cols-[1.25fr_1fr] xl:grid-cols-[1.25fr_1fr_.75fr]">
        <div className="grid grid-cols-3 gap-1.5">
          {items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase())).map(({ label, icon: Icon }) => (
            <button type="button" key={label} onClick={() => { setCopied(label === "Meeting notes"); setQuery(label === "Meeting notes" ? "" : label); }} title={label}
              className={`${styleButton} grid aspect-square min-w-0 place-content-center justify-items-center gap-1 !px-1 !py-0`}>
              <Icon className="size-4 flex-none text-[#c8bfff]" aria-hidden="true" />
              <span className="max-w-full truncate text-[10px]">{label}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-1.5" aria-label="Sample battery readings">
          {[{ name: "Laptop", percent: 85 }, { name: "Headphones", percent: 67 }, { name: "Mouse", percent: 54 }].map(({ name, percent }) => (
            <div key={name} className="flex min-w-0 items-center justify-between gap-1 rounded-lg bg-white/8 px-2 py-2 text-[10px] text-white/80">
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-300"><BatteryCharging className="size-3" aria-hidden="true" />{percent}%</span>
              <span className="truncate" title={name}>{name}</span>
            </div>
          ))}
        </div>
        <div className="hidden grid-cols-2 gap-1.5 xl:grid" aria-label="Sample pinned apps">
          {[{ name: "Music", icon: Music }, { name: "Send", icon: Lock }, { name: "Inbox", icon: Mail }, { name: "People", icon: Users }].map(({ name, icon: Icon }) => (
            <div key={name} className="grid aspect-square place-content-center justify-items-center gap-1 rounded-lg bg-white/8 px-1 text-[9px] text-white/80">
              <Icon className="size-3.5 text-[#c8bfff]" aria-hidden="true" />{name}
            </div>
          ))}
        </div>
      </div>
      <p className="mb-0 mt-3 text-xs text-[#bdb2ff]" aria-live="polite">{copied ? "Copied! · Clipboard demo" : "Try searching for Calculator or clicking Meeting notes."}</p>
    </>
  );
}

function CommunityDemo() {
  const people = ["Maya Chen", "Noah Patel", "Lena Ortiz"];
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState("");
  const [preview, setPreview] = useState("");
  return (
    <>
      <input className={fieldStyle} aria-label="Find a sample Community member" placeholder="Find by username or name" value={query} onChange={(event) => { setQuery(event.target.value); setPerson(""); setPreview(""); }} />
      <div className="mt-3 flex flex-wrap gap-2">
        {people.filter((name) => name.toLowerCase().includes(query.toLowerCase()) || name.toLowerCase().replace(" ", "_").startsWith(query.replace(/^@/, "").toLowerCase())).map((name) => (
          <button type="button" key={name} className={styleButton} aria-pressed={person === name} onClick={() => { setPerson(name); setPreview(""); }}>
            <span className="mr-1.5 text-emerald-300">●</span>{name}
          </button>
        ))}
      </div>
      {person && <div className="mt-3 flex flex-wrap gap-2">{["Message", "Clipboard", "File", "Chat"].map((label) =>
        <button type="button" className={styleButton} key={label} onClick={() => setPreview(label)}>{label}</button>)}</div>}
      <p className="mb-0 mt-3 text-xs text-[#bdb2ff]" aria-live="polite">{preview ? preview + " preview for " + person + "." : "Choose an online sample member."}</p>
    </>
  );
}

function AlertDemo() {
  const [effect, setEffect] = useState<typeof effects[number]>("Aurora");
  const [play, setPlay] = useState(0);
  const reduced = useReducedMotion();
  return (
    <>
      <div className="relative isolate overflow-hidden rounded-xl border border-white/20 bg-black p-3">
        {play > 0 && <motion.span key={play} data-demo-effect={effect} aria-hidden="true" className="demo-alert-glow pointer-events-none absolute inset-0 -z-10" initial={false}
          animate={reduced ? { opacity: [0.3, 0] } : { opacity: [0.7, 0], scale: [0.72, 1.24], rotate: effect === "Radar" || effect === "Orbit" ? [0, 110] : 0 }}
          transition={{ duration: reduced ? 0.24 : 1.4 }} />}
        <div className="flex flex-wrap items-center gap-2">
          <Sun className="size-4 text-amber-300" aria-hidden="true" />
          <span className="text-sm font-semibold">24°C · Clear</span>
          <span className="ml-auto text-xs font-medium text-emerald-300">AQI 2/5 · Fair</span>
        </div>
        <p className="mb-0 mt-1 text-[11px] text-white/65">Sample alert · OpenWeather</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select aria-label="Choose an alert animation" className={styleButton + " [color-scheme:dark]"} value={effect} onChange={(event) => { setEffect(event.target.value as typeof effect); setPlay((n) => n + 1); }}>
          {effects.map((name) => <option key={name}>{name}</option>)}
        </select>
        <button type="button" className={styleButton} onClick={() => setPlay((n) => n + 1)}>Play alert</button>
      </div>
    </>
  );
}

function ChatDemo() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  return open ? (
    <form onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { setMessages((items) => [...items.slice(-2), draft.trim()]); setDraft(""); } }}>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold">Maya Chen <button type="button" className={styleButton} onClick={() => { setOpen(false); setMessages([]); setDraft(""); }}>Close</button></div>
      <div className="my-3 grid gap-1.5 text-xs" aria-live="polite"><p className="m-0 justify-self-start rounded-xl bg-white/8 p-2">Hi, I’m here.</p>
        {messages.map((message, i) => <p className="m-0 max-w-full justify-self-end break-words rounded-xl bg-[#b7a8ff]/24 p-2" key={i}>{message}</p>)}</div>
      <div className="flex gap-2"><input aria-label="Sample chat message" placeholder="Message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={120} className={fieldStyle} />
        <button type="submit" className={styleButton}>Send</button></div>
    </form>
  ) : <div className="grid min-h-32 place-content-center justify-items-center gap-3 text-center">
    <p className="m-0 font-display text-xl font-semibold">Start a chat</p>
    <p className="m-0 text-xs text-white/65">End-to-end encrypted in the app.</p>
    <button type="button" className={styleButton} onClick={() => setOpen(true)}>New Chat</button>
  </div>;
}

function MailDemo() {
  const [account, setAccount] = useState("Work");
  const [message, setMessage] = useState("");
  const subjects = account === "Work" ? ["Design review", "Friday handoff"] : ["Dinner on Saturday", "Your library hold"];
  return (
    <>
      <select aria-label="Sample mail account" className={styleButton + " [color-scheme:dark]"} value={account} onChange={(event) => { setAccount(event.target.value); setMessage(""); }}>
        <option>Work</option><option>Personal</option>
      </select>
      <div className="mt-3 grid gap-2">
        {message ? <>
          <p className="m-0 font-semibold">{message}</p>
          <p className="m-0 text-xs text-white/70">Here’s the latest update. I’ll send the details this afternoon.</p>
          <button type="button" className={styleButton + " justify-self-start"} onClick={() => setMessage("")}>Back to inbox</button>
        </> : subjects.map((subject, index) =>
          <button type="button" key={subject} className={styleButton + " flex items-center justify-between gap-2 text-left"} onClick={() => setMessage(subject)}>
            {subject}<span className="text-white/65">{index === 0 ? "10:42" : "09:15"}</span>
          </button>)}
      </div>
    </>
  );
}

function CalculatorDemo() {
  const [number, setNumber] = useState("12 × 8");
  const [history, setHistory] = useState(false);
  return (
    <>
      <output className="block rounded-xl bg-black/45 px-4 py-3 text-right font-mono text-3xl text-white">{number}</output>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={styleButton} onClick={() => setNumber("12 × 89")}>Press 9</button>
        <button type="button" className={styleButton + " inline-flex items-center gap-1.5"} onClick={() => setNumber("12 × 8")}><RotateCcw className="size-3" aria-hidden="true" /> Undo</button>
        <button type="button" className={styleButton} onClick={() => setHistory((shown) => !shown)} aria-pressed={history}>History</button>
      </div>
      {history && <p className="mb-0 mt-3 text-xs text-white/70">12 × 8 = 96 · 44 ÷ 2 = 22 · 18 + 4 = 22</p>}
    </>
  );
}

function CloudDemo() {
  const [provider, setProvider] = useState("Google Drive");
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-2">{["Google Drive", "OneDrive"].map((name) =>
        <button type="button" key={name} className={styleButton} aria-pressed={provider === name} onClick={() => { setProvider(name); setSaved(false); }}>{name}</button>)}</div>
      <button type="button" className={styleButton + " mt-3 flex items-center gap-2"} onClick={() => setSaved(true)}>
        <FileText className="size-4 text-[#bdb2ff]" aria-hidden="true" /> Save sample file
      </button>
      <p aria-live="polite" className="mb-0 mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
        {saved && <><Check className="size-4" aria-hidden="true" /> Saved to the Shelf and {provider} · TopShelf</>}
      </p>
    </>
  );
}

function PowerDemo() {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(true);
  const devices = [["Laptop", 87], ["Connected device", 64]];
  return (
    <>
      <div className="flex items-center justify-between rounded-xl border border-white/20 bg-black p-3" aria-live="polite">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
          <BatteryCharging className={`size-5 ${zoom ? "motion-safe:transition-transform motion-safe:hover:scale-125" : ""}`} aria-hidden="true" /> {devices[index][1]}%
        </span>
        <span className="text-xs text-white/75">{devices[index][0]}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={styleButton} onClick={() => setIndex((i) => (i + 1) % devices.length)}>Show next device</button>
        <button type="button" className={styleButton} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>Hover magnification</button>
      </div>
    </>
  );
}

const demos = { shelf: ShelfDemo, community: CommunityDemo, chat: ChatDemo, alerts: AlertDemo, mail: MailDemo, calculator: CalculatorDemo, cloud: CloudDemo, power: PowerDemo };

export function WhatsNew() {
  const [area, setArea] = useState<Area>("shelf");
  const reduced = useReducedMotion();
  const selected = areas.find((item) => item.id === area) ?? areas[0];
  const Demo = demos[area];
  return (
    <section id="whats-new" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 pb-20 pt-12 sm:px-8 sm:pb-32" aria-labelledby="whats-new-title">
      <SectionHeading id="whats-new-title" kicker="What’s new">
        A better island <b>for everyday work.</b>
      </SectionHeading>
      <div className="mt-8 overflow-hidden rounded-[32px] border border-[#ddd9f3] bg-[#f0eef9] p-4 sm:p-6">
        <div role="group" aria-label="Interactive feature demos" className="flex flex-wrap gap-2">
          {areas.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={id === area} onClick={() => setArea(id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d9d3ed] bg-white px-3 py-2 font-display text-sm font-medium text-[#38316b] transition-colors hover:bg-[#e2dcff] aria-pressed:border-[#35306a] aria-pressed:bg-[#35306a] aria-pressed:text-white">
              <Icon className="size-4" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={area} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.19 }} className="mt-5 grid items-stretch gap-4 md:grid-cols-[0.85fr_1.15fr]">
            <div className="flex flex-col justify-center p-3 sm:p-6">
              <h3 className="m-0 text-balance font-display text-[clamp(25px,3vw,43px)] font-semibold leading-[1.08] tracking-[-.05em] text-[#211d39]">{selected.heading}</h3>
              <p className="my-4 max-w-[28rem] text-[16px] leading-relaxed text-[#504962]">{selected.detail}</p>
              <a href="/changelog" className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#4c3e9b] underline underline-offset-4">Release notes <ArrowRight className="size-4" aria-hidden="true" /></a>
            </div>
            <div className="min-h-[205px] overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_at_10%_0%,#393064_0%,#191728_55%)] p-4 text-white sm:p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#d7ceff]"><span className="flex items-center gap-1.5"><Home className="size-4" aria-hidden="true" /> TopShelf</span><span>Interactive demo</span></div>
              <Demo />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
