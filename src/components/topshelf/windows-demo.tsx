"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChevronDown, ChevronUp, Folder, RotateCcw, Search } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useDemo } from "@/components/demo-provider";
import { formatTime } from "@/lib/utils";
import { AlbumArt, TrackMeta, TransportControls } from "./bits";
import { DeskFile, ShelfTray, useDesktopDrop } from "./shelf";
import { JoinButton, useTimerLabels } from "./widgets";

const tools = [
  { id: "focus", name: "Focus timer" },
  { id: "shelf", name: "File Shelf" },
  { id: "music", name: "Now Playing" },
  { id: "calendar", name: "Calendar" },
  { id: "breaks", name: "Breaks" },
] as const;

type Tool = (typeof tools)[number]["id"];

const actionClass = "min-h-10 shrink-0 rounded-full bg-[#d9d2ff] px-3.5 text-[13px] font-semibold text-[#211b39] transition-colors hover:bg-[#ebe6ff]";

function FocusControls() {
  const { timerLeft, timerTotal, toggleTimer, resetTimer } = useDemo();
  const { action } = useTimerLabels();

  return (
    <div className="grid gap-3 px-3.5 pb-3.5 pt-2 sm:px-5 sm:pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span role="timer" aria-label="Focus time remaining" className="font-display text-[clamp(30px,3.7vw,45px)] font-medium leading-none tabular-nums tracking-[-.05em]">
          {formatTime(timerLeft)}
        </span>
        <div className="flex items-center gap-1.5">
          {action !== "Start" && (
            <button type="button" onClick={resetTimer} aria-label="Reset timer" className="grid size-9 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10">
              <RotateCcw size={15} aria-hidden="true" />
            </button>
          )}
          <button type="button" className={actionClass} onClick={toggleTimer}>{action}</button>
        </div>
      </div>
      <div aria-hidden="true" className="h-0.5 overflow-hidden rounded-full bg-white/12">
        <div
          className="h-full rounded-full bg-[#b5a6ff] transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${(timerLeft / timerTotal) * 100}%` }}
        />
      </div>
    </div>
  );
}

export function WindowsDemo() {
  const demo = useDemo();
  const app = useApp();
  const desktopDrop = useDesktopDrop();
  const [tool, setTool] = useState<Tool>("focus");
  const [open, setOpen] = useState(true);
  const contentId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);

  function showShelf() {
    setTool("shelf");
    setOpen(true);
  }

  return (
    <figure aria-labelledby="windows-demo-caption" className="m-0">
      <div className="mx-auto w-[94%] sm:w-[92%]">
        <div className="relative rounded-t-[clamp(12px,2vw,20px)] rounded-b-[7px] border border-[#5c5f64] bg-[#202226] p-[1.15%] pt-[2.5%] pb-[1.8%] shadow-[inset_0_1px_1px_#ffffff30,0_25px_56px_-31px_#26272d99]">
          <span aria-hidden="true" className="absolute left-1/2 top-[2%] z-20 size-[4px] -translate-x-1/2 rounded-full bg-[#636872] ring-1 ring-black/60" />
          <div
            onDragOver={desktopDrop.onDragOver}
            onDrop={desktopDrop.onDrop}
            className="relative isolate aspect-[16/10] min-h-[256px] w-full overflow-hidden rounded-t-[clamp(6px,1.35vw,13px)] rounded-b-[3px] bg-[radial-gradient(ellipse_at_82%_93%,#ede6d9,transparent_66%),linear-gradient(145deg,#e8eeea,#dbe5df_47%,#d2dfd8)] sm:min-h-[300px]"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -right-[19%] bottom-[9%] h-[56%] w-[90%] -rotate-[23deg] rounded-[45%] border border-white/60 bg-[linear-gradient(130deg,#f8f8f1de,#edf2e333_60%,#adcbc065)] shadow-[0_18px_38px_-28px_#4f746d]"/>
            <div className="absolute bottom-9 left-[4%] flex items-end gap-1 sm:bottom-11">
              <AnimatePresence initial={false}>
                {demo.files.filter((file) => !file.inTray).map((file) => (
                  <DeskFile key={file.id} file={file} onActivate={showShelf} />
                ))}
              </AnimatePresence>
            </div>

            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 flex h-7 items-center justify-center gap-3 border-t border-white/70 bg-[#f6f7f3]/85 text-[#485450] backdrop-blur-sm sm:h-8">
              <span className="grid size-3.5 grid-cols-2 grid-rows-2 gap-px text-[#3378b9]">
                <i className="bg-current" /><i className="bg-current" /><i className="bg-current" /><i className="bg-current" />
              </span>
              <Search className="size-3.5" strokeWidth={1.7} />
              <Folder className="size-4 fill-[#efcd7d] text-[#946f2a]" strokeWidth={1.4} />
              <span className="absolute right-2 text-[9px] tabular-nums sm:right-3 sm:text-[10px]">10:26 AM</span>
            </div>

            <div
              role="region"
              aria-label="Windows TopShelf demo"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                const id = demo.takeDraggedFile(event);
                if (id) {
                  demo.moveFile(id, true);
                  showShelf();
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && open) {
                  setOpen(false);
                  toggleRef.current?.focus();
                }
              }}
              className="absolute left-1/2 top-3 z-10 w-[92%] max-w-[390px] -translate-x-1/2 overflow-hidden rounded-[17px] border border-white/15 bg-[#17181d] text-white shadow-[0_12px_32px_-11px_#2931339e] sm:top-4 sm:w-[78%] sm:rounded-[21px]"
            >
              <div className="flex min-h-10 items-center gap-2 px-2.5 pl-3.5 sm:min-h-11 sm:pl-5">
                {/* eslint-disable-next-line @next/next/no-img-element -- existing TopShelf mark */}
                <img src="/brand/logo-mark.png" width={17} height={17} alt="" className="size-[17px] shrink-0 object-contain" />
                <span className="font-display text-[13px] font-semibold">TopShelf</span>
                <div className="ml-auto">
                  {open && (
                    <div className="relative">
                      <select
                        aria-label="TopShelf tool"
                        value={tool}
                        onChange={(event) => setTool(event.target.value as Tool)}
                        className="min-h-9 w-[105px] cursor-pointer appearance-none rounded-lg bg-transparent pr-4 text-[12px] text-white/85 outline-offset-2 [color-scheme:dark] hover:text-white"
                      >
                        {tools.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                      </select>
                      <ChevronDown size={12} aria-hidden="true" className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 text-white/60" />
                    </div>
                  )}
                </div>
                <button
                  ref={toggleRef}
                  type="button"
                  aria-label={open ? "Collapse TopShelf" : "Open TopShelf"}
                  aria-expanded={open}
                  aria-controls={contentId}
                  onClick={() => setOpen((current) => !current)}
                  className="grid size-[30px] shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
                >
                  {open ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                </button>
              </div>
              <div id={contentId} hidden={!open}>
                {tool === "focus" && <FocusControls />}
                {tool === "shelf" && (
                  <div className="px-3.5 pb-3 sm:px-5">
                    <ShelfTray className="max-h-20" emptyLabel="Tap or drag a sample file onto the Shelf." />
                  </div>
                )}
                {tool === "music" && (
                  <div className="flex flex-wrap items-center gap-2 px-3.5 pb-3.5 pt-1 sm:px-5">
                    <AlbumArt art={demo.track.art} className="size-9 shrink-0 rounded-lg" />
                    <TrackMeta />
                    <TransportControls className="ml-auto gap-0.5 [&_button]:size-9" />
                  </div>
                )}
                {tool === "calendar" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3.5 pt-1 sm:px-5">
                    <div>
                      <p className="m-0 font-display text-[15px] font-semibold">Design review</p>
                      <p className="m-0 text-xs text-white/65">In 4 min · 10:30</p>
                    </div>
                    <JoinButton />
                  </div>
                )}
                {tool === "breaks" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3.5 pt-1 sm:px-5">
                    <p className="m-0 font-display text-[15px] font-semibold">20-second eye break</p>
                    <button type="button" className={actionClass} onClick={(event) => app.startBreak("short", event.currentTarget)}>Break now</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="relative -mx-[3%] h-[clamp(9px,1.1vw,15px)] rounded-b-[42%_100%] bg-[linear-gradient(180deg,#74777e_0%,#454950_45%,#272a2e_100%)] shadow-[0_17px_24px_-15px_#1f212a9e]">
          <span className="absolute inset-x-[9%] top-0 h-px bg-white/45" />
        </div>
      </div>
      <figcaption id="windows-demo-caption" className="mt-4 text-center text-sm text-muted">
        Try the timer or choose another tool.
      </figcaption>
    </figure>
  );
}
