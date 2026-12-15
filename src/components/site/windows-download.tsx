import { Download, Monitor } from "lucide-react";
import { windowsRelease } from "@/config/windows-release";
import { ButtonLink, Kicker } from "@/components/ui/primitives";

export function WindowsDownload() {
  return (
    <section id="windows" aria-labelledby="windows-title" className="mb-14 scroll-mt-24 rounded-[30px] bg-lavender p-5 sm:p-8">
      <Kicker>Windows preview {windowsRelease.version} · Build {windowsRelease.build}</Kicker>
      <h2 id="windows-title" className="mb-2 mt-2 flex items-center gap-3 text-balance font-display text-[clamp(25px,3.6vw,36px)] font-semibold tracking-[-.035em]">
        <Monitor className="size-7 flex-none text-accent-deep" strokeWidth={1.8} aria-hidden="true" />
        Download TopShelf for Windows
      </h2>
      <p className="m-0 max-w-[49rem] text-[15.5px] leading-relaxed text-muted">
        Choose the installer for your PC’s processor. If you’re unsure, check <b>Settings › System › About › System type</b>.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {windowsRelease.installers.map((installer) => (
          <article key={installer.id} className="flex flex-col items-start gap-3 rounded-[22px] bg-white p-4 sm:p-5">
            <div>
              <h3 className="m-0 font-display text-lg font-semibold">{installer.label} ({installer.id})</h3>
              <p className="m-0 text-sm text-muted">{installer.requirements}</p>
            </div>
            <ButtonLink href={installer.url} size="sm" variant={installer.id === "x64" ? "dark" : "outline"} className="max-w-full">
              <Download className="size-4" aria-hidden="true" />
              Download {installer.id} installer
            </ButtonLink>
            <details className="max-w-full text-sm text-muted">
              <summary className="cursor-pointer">SHA-256 checksum</summary>
              <code className="mt-1 block break-all text-xs">{installer.sha256}</code>
            </details>
          </article>
        ))}
      </div>
      <p className="mb-0 mt-5 max-w-[49rem] text-sm leading-relaxed text-muted">
        After installing, open TopShelf from the system tray or press <b>Ctrl + Alt + Space</b>.
        The preview installers are unsigned. Cloud Save supports Google Drive and OneDrive. Inbox reads messages from accounts set up in classic Outlook.
        See the <a className="underline underline-offset-4" href={windowsRelease.releasePage}>Windows release notes</a> for feature availability.
      </p>
    </section>
  );
}
