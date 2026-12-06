"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BatteryCharging,
  Check,
  CloudUpload,
  FileText,
  HardDrive,
  Keyboard,
  Link2,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { MenuBar, Wallpaper } from "@/components/mac/macbook";
import { Segmented } from "@/components/ui/motion-primitives";
import { Button } from "@/components/ui/primitives";
import { cn, easeOut } from "@/lib/utils";

function DesktopDemo({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="relative isolate flex h-full min-h-[460px] flex-col items-center justify-center px-3 pb-4 pt-14 sm:px-6">
      <Wallpaper className="opacity-65" />
      <MenuBar size="sm" clock="9:41" />
      <div aria-hidden="true" className="absolute left-1/2 top-0 z-10 flex w-[min(230px,90%)] -translate-x-1/2 items-center justify-center gap-2 rounded-b-[18px] bg-black px-3 py-2.5 text-[13px] font-semibold text-white shadow-lg">
        <Icon className="size-4 text-white/70" strokeWidth={1.8} />
        {label}
      </div>
      <div className="relative w-full max-w-[410px] rounded-[26px] border border-white/80 bg-white/95 p-4 shadow-[0_32px_68px_-36px_rgba(20,20,45,.65)] sm:p-5">
        {children}
      </div>
      <p className="relative m-0 mt-3 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-ink/70">Interactive demo · Sample data</p>
    </div>
  );
}

function SampleFile() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#f5f5f8] px-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-accent-deep">
        <FileText aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <b className="block truncate font-display text-sm font-semibold">Project brief.pdf</b>
        <span className="block text-xs text-muted">Sample file · 2.4 MB</span>
      </div>
    </div>
  );
}

function DemoStatus({ children, warning = false }: { children: string; warning?: boolean }) {
  return (
    <div role="status" aria-live="polite" className="min-h-[52px]">
      <AnimatePresence initial={false} mode="wait">
        <motion.p
          key={children}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: easeOut }}
          className={cn("m-0 flex min-h-[52px] items-center gap-2 rounded-xl px-3 py-2 text-sm leading-snug",
            warning ? "bg-[#fff0dc] text-[#743a0f]" : "bg-[#edf2ff] text-[#303978]")}
        >
          {warning ? <TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> : <Check className="size-4 shrink-0" aria-hidden="true" />}
          {children}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

export function CloudSaveDemo() {
  const id = useId();
  const [drive, setDrive] = useState<"google" | "microsoft">("google");
  const [full, setFull] = useState(false);
  const [phase, setPhase] = useState<"ready" | "uploading" | "saved" | "pending">("ready");
  const name = drive === "google" ? "Google Drive" : "OneDrive";

  useEffect(() => {
    if (phase !== "uploading") return;
    const timer = window.setTimeout(() => setPhase(full ? "pending" : "saved"), 750);
    return () => window.clearTimeout(timer);
  }, [phase, full]);

  const status = {
    ready: "Ready to save the sample file to Shelf and " + name + ".",
    uploading: "Saved to Shelf. Uploading to " + name + "…",
    saved: "Saved to Shelf and the TopShelf folder in " + name + ".",
    pending: name + " is full. The file is on your Shelf and waiting to upload.",
  }[phase];

  return (
    <DesktopDemo icon={CloudUpload} label="Cloud Save">
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="m-0 font-display text-lg font-semibold">Save to Cloud</h4>
          <kbd className="rounded-lg border border-line bg-white px-2 py-1 text-sm text-muted" aria-label="Control Option Command S">⌃⌥⌘S</kbd>
        </div>
        <Segmented
          id={id}
          label="Cloud drive"
          value={drive}
          options={[{ value: "google", label: "Google Drive" }, { value: "microsoft", label: "OneDrive" }]}
          onChange={(value) => {
            setDrive(value);
            setPhase("ready");
          }}
        />
        <SampleFile />
        <DemoStatus warning={phase === "pending"}>{status}</DemoStatus>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="dark" disabled={phase === "uploading"} onClick={() => setPhase("uploading")}>
            {phase === "uploading" ? "Uploading…" : phase === "pending" ? "Try again" : "Save sample file"}
          </Button>
          <button
            type="button"
            aria-label="Simulate low storage on the cloud drive"
            aria-pressed={full}
            disabled={phase === "uploading"}
            onClick={() => setFull((value) => !value)}
            className="min-h-11 rounded-full border border-line-strong px-3 text-xs font-semibold text-muted aria-pressed:bg-peach aria-pressed:text-[#743a0f] disabled:opacity-50"
          >
            {full ? "Drive full · On" : "Simulate full drive"}
          </button>
        </div>
      </div>
    </DesktopDemo>
  );
}

export function DeviceHealthDemo() {
  const [phase, setPhase] = useState<"ready" | "alert" | "snoozed">("ready");
  const low = phase !== "ready";
  const devices = [
    { icon: BatteryCharging, label: "This Mac", value: low ? "12%" : "78%" },
    { icon: Keyboard, label: "Keyboard", value: "68%" },
    { icon: HardDrive, label: "Free storage", value: "82 GB" },
  ];

  return (
    <DesktopDemo icon={BatteryCharging} label="Device Health">
      <div className="grid gap-3">
        <h4 className="m-0 font-display text-lg font-semibold">Device Health</h4>
        <ul className="m-0 grid list-none gap-1 p-0">
          {devices.map(({ icon: Icon, label, value }) => (
            <li key={label} className="flex items-center gap-2.5 rounded-xl bg-[#f5f5f8] px-3 py-2 text-sm">
              <Icon aria-hidden="true" className="size-[17px] shrink-0 text-muted" strokeWidth={1.8} />
              <span className="flex-1">{label}</span>
              <motion.b
                key={value}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("font-semibold tabular-nums", low && label === "This Mac" && "text-[#9D4C1C]")}
              >
                {value}
              </motion.b>
            </li>
          ))}
        </ul>
        <DemoStatus warning={phase === "alert"}>
          {phase === "ready" ? "Battery and storage look good."
            : phase === "alert" ? "Mac battery is below 20%. Connect power when you can."
            : "Battery alert snoozed."}
        </DemoStatus>
        <div>
          <Button variant="dark" onClick={() => setPhase(phase === "ready" ? "alert" : phase === "alert" ? "snoozed" : "ready")}>
            {phase === "ready" ? "Simulate low battery" : phase === "alert" ? "Snooze alert" : "Reset demo"}
          </Button>
        </div>
      </div>
    </DesktopDemo>
  );
}

export function SendSecurelyDemo() {
  const [phase, setPhase] = useState<"ready" | "encrypting" | "shared" | "revoked">("ready");

  useEffect(() => {
    if (phase !== "encrypting") return;
    const timer = window.setTimeout(() => setPhase("shared"), 700);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const status = {
    ready: "Create an end-to-end encrypted share with OnePeek.",
    encrypting: "Encrypting the sample file before uploading…",
    shared: "Private link created. Expires in 24 hours or after 1 view.",
    revoked: "Link revoked. Recipients can no longer open it.",
  }[phase];

  return (
    <DesktopDemo icon={ShieldCheck} label="Send Securely">
      <div className="grid gap-3">
        <h4 className="m-0 font-display text-lg font-semibold">Send Securely</h4>
        <SampleFile />
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="rounded-xl border border-line px-3 py-2">Expiry <b className="block font-semibold">24 hours</b></span>
          <span className="rounded-xl border border-line px-3 py-2">View limit <b className="block font-semibold">1 view</b></span>
        </div>
        <DemoStatus>{status}</DemoStatus>
        <div>
          <Button
            variant="dark"
            disabled={phase === "encrypting"}
            onClick={() => setPhase(phase === "shared" ? "revoked" : phase === "revoked" ? "ready" : "encrypting")}
          >
            <Link2 aria-hidden="true" className="size-4" />
            {phase === "encrypting" ? "Encrypting…" : phase === "shared" ? "Revoke demo link" : phase === "revoked" ? "Reset demo" : "Create demo link"}
          </Button>
        </div>
      </div>
    </DesktopDemo>
  );
}
