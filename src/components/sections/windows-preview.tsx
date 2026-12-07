import Image from "next/image";
import { ArrowRight, Monitor } from "lucide-react";
import { windowsRelease } from "@/config/windows-release";
import { Reveal } from "@/components/ui/motion-primitives";
import { ButtonLink, Kicker } from "@/components/ui/primitives";

export function WindowsPreview() {
  return (
    <section aria-labelledby="windows-preview-title" className="px-4 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto grid max-w-[1136px] items-center gap-8 overflow-hidden rounded-[34px] bg-[#eef0ff] p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Reveal>
          <Kicker>Windows preview</Kicker>
          <h2 id="windows-preview-title" className="my-3 text-balance font-display text-[clamp(32px,4vw,53px)] font-semibold leading-[1.03] tracking-[-.04em]">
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
        <Reveal delay={0.1} className="min-w-0 overflow-hidden rounded-[23px] bg-[radial-gradient(ellipse_at_65%_30%,#96abff_0%,#cab0ef_40%,#606cc2_100%)] motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:-translate-y-1">
          <Image
            src="/windows/topshelf-dashboard.png"
            width={1280}
            height={600}
            sizes="(min-width: 1024px) 590px, 92vw"
            className="block w-full object-contain"
            alt="TopShelf’s Windows island showing the dashboard, shortcuts and module icons"
          />
        </Reveal>
      </div>
    </section>
  );
}
