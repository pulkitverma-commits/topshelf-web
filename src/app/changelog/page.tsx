import type { Metadata } from "next";
import { Clock } from "lucide-react";
import { siteConfig } from "@/config/site";
import { windowsRelease } from "@/config/windows-release";
import { PageHead, Subpage } from "@/components/site/subpage";
import { DownloadButton } from "@/components/delight/download";
import { DEVELOPMENT_NOTES, RELEASES } from "@/lib/pages";

export const metadata: Metadata = {
  title: { absolute: "What’s new in TopShelf for Mac and Windows" },
  description: "Release notes for the TopShelf Mac app and Windows preview, including the File Shelf, Breaks and Sense.",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  return (
    <Subpage crumbs={[{ name: "What's new", path: "/changelog" }]}>
      <PageHead kicker="Release notes" title={<>What&apos;s new in <b>TopShelf.</b></>} lead="Every release, newest first." />
      <section aria-labelledby="windows-release-title" className="mb-8 rounded-[26px] bg-lavender p-5 sm:p-7">
        <h2 id="windows-release-title" className="m-0 font-display text-2xl font-semibold">
          Windows preview {windowsRelease.version}
        </h2>
        <ul className="mb-4 mt-3 max-w-[50rem] space-y-1.5 pl-5 text-[15.5px] text-muted">
          <li>See three full rows of larger square Shelf tiles, with a compact Device power column in the middle and four pinned apps on the right.</li>
          <li>After a file arrives, your next expansion shows the full-width Shelf with the newest file first. The standard view returns after 60 seconds.</li>
          <li>Clear removes Shelf file copies and the clipboard history shown there, including pinned items.</li>
          <li>Search TopShelf apps, files, people and actions from Home.</li>
          <li>Find online people with Community, exchange items, or open a one-to-one OnePeek chat inside the island.</li>
          <li>Get weather and air-quality alerts from OpenWeather every six hours without an API key. Detect your city automatically or set it manually.</li>
          <li>Pin up to four apps from Settings → Modules.</li>
          <li>Open recent Outlook messages inline, undo calculator keystrokes, and keep up to 500 calculations.</li>
          <li>Copy again directly from Shelf tiles, magnify icons on hover and rotate through supported battery readings.</li>
        </ul>
        <a href={windowsRelease.downloadPage} className="font-semibold text-accent-deep underline underline-offset-4">
          Download the Windows preview
        </a>
      </section>
      <section aria-labelledby="in-development" className="mb-8 rounded-[26px] bg-peach p-5 sm:p-7">
        <h2 id="in-development" className="m-0 font-display text-2xl font-semibold">In development builds</h2>
        <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
          {DEVELOPMENT_NOTES.map((feature) => (
            <li key={feature.h}>
              <a href={feature.href} className="block h-full rounded-2xl bg-white/75 p-4 hover:bg-white">
                <b className="font-display font-semibold">{feature.h}</b>
                <span className="mt-1 block text-sm text-muted">{feature.p}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <ol className="m-0 flex list-none flex-col gap-8 p-0 pb-24">
        {RELEASES.map((r, ri) => (
          <li key={r.version} className="grid gap-5 rounded-[30px] bg-white p-6 shadow-[inset_0_0_0_1px_var(--color-line)] sm:p-9 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]">
            <div className="flex flex-col items-start gap-3">
              <h2 className="m-0 font-display text-[34px] font-semibold tracking-[-.035em]">{r.version}</h2>
              {r.build && <span className="text-sm text-muted">Build {r.build}</span>}
              <span className="text-sm text-muted">{r.size} disk image</span>
              {ri === 0 ? (
                <DownloadButton size="sm" />
              ) : (
                <a href={r.file} download className="text-sm underline underline-offset-4">
                  Download {r.version}
                </a>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {r.items.map((it) => (
                  <li key={it.h} className="rounded-[20px] bg-canvas p-5">
                    <h3 className="m-0 font-display text-lg font-semibold">{it.h}</h3>
                    <p className="m-0 mt-1 text-[15.5px] text-muted">{it.p}</p>
                  </li>
                ))}
              </ul>
              {"pending" in r && r.pending?.length ? (
                <div className="rounded-[20px] bg-peach p-5 text-[#5a2a0c]">
                  <h3 className="m-0 flex items-center gap-2 font-display text-lg font-semibold">
                    <Clock className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    Coming in the next update
                  </h3>
                  <p className="m-0 mt-1 text-[14px] text-[#8A3D12]">Built and committed after this preview was made, so not in the download above. These ship in the next disk image.</p>
                  <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">
                    {r.pending.map((it) => (
                      <li key={it.h}>
                        <b className="font-display font-semibold">{it.h}.</b> <span className="text-[15px]">{it.p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {"changes" in r && r.changes?.length ? (
                <details className="rounded-[20px] bg-canvas p-5">
                  <summary className="cursor-pointer font-display text-lg font-semibold">In build {r.build}</summary>
                  <p className="m-0 mt-1 text-[14px] text-muted">Every change since the previous download, as committed.</p>
                  <ul className="m-0 mt-3 flex list-disc flex-col gap-1.5 pl-5 text-[15px]">
                    {r.changes.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="sr-only">{siteConfig.name}</p>
    </Subpage>
  );
}
