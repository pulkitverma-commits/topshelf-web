import { Ban, HardDrive, Lock, MailCheck, ToggleLeft } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/ui/motion-primitives";

const PROMISES = [
  { Icon: Ban, title: "Use TopShelf without signing up", body: "TopShelf uses no analytics, telemetry or crash reporting. Account connections and permissions are requested when you set up a feature that needs them." },
  { Icon: Lock, title: "Connections you choose", body: "Live Scores fetches your chosen competitions, Assistant sends requests you approve, and Send Securely uploads encrypted shares. Cloud Save in development builds connects to the drive you choose." },
  { Icon: ToggleLeft, title: "Off until you choose", body: "Inbox, Live Scores, Clipboard and Assistant stay off until you turn them on. Break reminders and watched folders are off until you set them up." },
  { Icon: HardDrive, title: "Saved on your Mac by default", body: "Clipboard history, shelf copies, notes, break stats and wellness history are stored locally. Connected Cloud Save uploads the copies you choose, and the macOS Keychain stores sign-in tokens and API keys." },
  { Icon: MailCheck, title: "Reads only what's needed", body: "From Mail, only unread counts are read, never messages, senders or subjects. TopShelf never opens Mail; it checks about once a minute while Mail is running. Calendar is read-only." },
];

export function Privacy() {
  return (
    <section id="privacy" aria-labelledby="privacy-title" className="bg-[#1C1C1E] py-24 text-white sm:py-[140px]">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-8 min-[901px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Reveal className="flex flex-col gap-[18px]">
          <p className="m-0 text-[13px] uppercase tracking-[.08em] text-white/55">Private by design</p>
          <h2 id="privacy-title" className="m-0 text-balance font-display text-[clamp(34px,4.8vw,64px)] font-medium leading-[1.03] tracking-[-.04em]">
            Your Mac. <b className="font-bold">Your data.</b>
          </h2>
          <p className="m-0 max-w-[420px] text-[17px] text-white/65">TopShelf is native Swift with no third-party code, and almost everything it does happens on your Mac.</p>
        </Reveal>
        <ul className="m-0 grid list-none gap-3 p-0">
          {PROMISES.map(({ Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 0.05} className="flex gap-4 rounded-[22px] bg-white/[.05] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]">
              <Icon className="mt-0.5 size-[22px] flex-none text-accent-soft" strokeWidth={1.7} aria-hidden="true" />
              <div>
                <b className="block font-display text-lg font-semibold tracking-[-.01em]">{title}</b>
                <span className="text-[15px] text-white/65">{body}</span>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
