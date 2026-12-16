import { ArrowRight, Monitor } from "lucide-react";
import { WindowsDemo } from "@/components/topshelf/windows-demo";
import { ButtonLink, Kicker } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/motion-primitives";
import { windowsRelease } from "@/config/windows-release";

export function WindowsPreview() {
  return (
    <section id="windows-preview" aria-labelledby="windows-preview-title" className="scroll-mt-24 px-4 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto grid max-w-[1136px] items-center gap-8 rounded-[34px] bg-white/65 px-3.5 py-7 ring-1 ring-line sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-10">
        <Reveal className="px-2 sm:px-0">
          <Kicker>Windows preview</Kicker>
          <h2 id="windows-preview-title" className="my-3 text-balance font-display text-[clamp(32px,4vw,49px)] font-semibold leading-[1.03] tracking-[-.04em]">
            TopShelf comes to Windows.
          </h2>
          <p className="my-4 max-w-[30rem] text-pretty text-[17px] text-muted">
            Keep files, music, meetings, timers and breaks within reach at the top of your PC’s screen.
          </p>
          <ButtonLink href={windowsRelease.downloadPage} variant="ghost">
            <Monitor className="size-5" strokeWidth={1.8} aria-hidden="true" />
            Get the Windows preview
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
          <p className="mb-0 mt-3 text-sm text-muted">Windows 10 and 11</p>
        </Reveal>
        <Reveal delay={0.1} className="min-w-0">
          <WindowsDemo />
        </Reveal>
      </div>
    </section>
  );
}
