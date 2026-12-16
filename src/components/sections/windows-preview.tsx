"use client";

import { AnimatePresence } from "motion/react";
import { ArrowRight, Monitor } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { DesktopWindow, Dock, MacBook, MenuBar } from "@/components/mac/macbook";
import { HeroBar, useBarController } from "@/components/topshelf/hero-bar";
import { DeskFile, useDesktopDrop } from "@/components/topshelf/shelf";
import { ButtonLink, Kicker } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/motion-primitives";
import { windowsRelease } from "@/config/windows-release";

export function WindowsPreview() {
  const controller = useBarController(true);
  const desktopDrop = useDesktopDrop();
  const { files } = useDemo();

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
          <figure aria-labelledby="windows-mac-preview-caption" className="m-0">
            <MacBook
              className="w-[94%] sm:w-[89%]"
              screenClassName="w-full min-h-[354px] sm:min-h-[382px] [&>.wallpaper]:bg-[radial-gradient(ellipse_at_85%_100%,#ecdbd0,transparent_60%),linear-gradient(140deg,#f4eae5,#eee6e8_48%,#dce9e3)]"
              onScreenDragOver={desktopDrop.onDragOver}
              onScreenDrop={desktopDrop.onDrop}
            >
              <MenuBar size="sm" clock="10:26" />
              <DesktopWindow className="left-[7%] top-[48%] h-[35%] w-[43%]" />
              <div className="absolute right-[3%] bottom-3 z-10 flex items-end gap-1 sm:bottom-12">
                <AnimatePresence initial={false}>
                  {files.filter((file) => !file.inTray).map((file) => (
                    <DeskFile key={file.id} file={file} onActivate={() => controller.show("shelf", true)} />
                  ))}
                </AnimatePresence>
              </div>
              <div className="hidden sm:block"><Dock /></div>
              <HeroBar controller={controller} dismissOnOutside={false} />
            </MacBook>
            <figcaption id="windows-mac-preview-caption" className="mx-auto mt-5 max-w-[34rem] text-center text-[14px] text-muted">
              Interactive Mac demo. Try the controls or drag a sample file onto the Shelf.
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
