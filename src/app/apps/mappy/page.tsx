import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, Download, Map } from "lucide-react";
import { Subpage } from "@/components/site/subpage";
import { siteConfig } from "@/config/site";

const pagePath = "/apps/mappy";
const description = "Turn a place into a custom map poster or wallpaper. Choose a palette and layout, then export a PNG, vector PDF, or SVG.";
const standaloneDownload = "/downloads/Mappy-0.1.0-Mac-Preview.dmg";
const editorPath = "/mappy.html";

export const metadata: Metadata = {
  title: "Mappy for TopShelf",
  description,
  alternates: { canonical: pagePath },
  openGraph: { title: "Mappy for TopShelf", description, url: pagePath, images: ["/mappy-editor.png"] },
};

export default function MappyPage() {
  return (
    <Subpage crumbs={[{ name: "TopShelf Apps", path: "/apps" }, { name: "Mappy", path: pagePath }]}>
      <header className="mt-5 grid items-center gap-7 overflow-hidden rounded-[32px] border border-[#dedfcf] bg-[#eef0df] p-6 sm:p-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <div>
          <span className="grid size-13 place-items-center rounded-2xl bg-[#26453a] text-[#f0d5a4]">
            <Map size={25} strokeWidth={1.65} aria-hidden="true" />
          </span>
          <h1 className="m-0 mt-5 font-display text-[clamp(44px,7vw,80px)] font-semibold leading-none tracking-[-.065em] text-[#24392f]">Mappy</h1>
          <p className="m-0 mt-4 max-w-[440px] text-pretty text-[18px] leading-relaxed text-[#47584e]">{description}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href={editorPath} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#26453a] px-4 text-[14px] font-semibold text-white hover:bg-[#365b4f]">
              Open editor <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a href={standaloneDownload} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#a6b2a1] bg-white/75 px-4 text-[14px] font-semibold text-[#26453a] hover:bg-white">
              Download Mappy for Mac <Download size={15} aria-hidden="true" />
            </a>
          </div>
          <p className="m-0 mt-3 text-[13px] text-[#4b5b50]">{siteConfig.requirements.systemRequirementsLabel}</p>
        </div>
        <Image
          src="/mappy-editor.png"
          alt="Mappy editing a Copenhagen map poster with a palette and export controls"
          width={1260}
          height={850}
          sizes="(min-width: 1024px) 650px, 100vw"
          priority
          className="h-auto w-full rounded-[16px] border border-[#50645a]/30 shadow-[0_25px_45px_-29px_#243f32]"
        />
      </header>
      <section aria-labelledby="in-topshelf" className="my-10 flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-line bg-white p-6 sm:my-14 sm:p-8">
        <div>
          <h2 id="in-topshelf" className="m-0 font-display text-[26px] font-semibold tracking-[-.04em]">Use Mappy inside TopShelf</h2>
          <p className="m-0 mt-2 max-w-[650px] text-[15px] leading-relaxed text-muted">
            The Mac preview includes Mappy under <strong>All Apps</strong>. Save editable projects and reopen them in either editor.
          </p>
        </div>
        <a href={siteConfig.links.dmg} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-[14px] font-semibold hover:bg-lavender">
          Download TopShelf <Download size={15} aria-hidden="true" />
        </a>
      </section>
    </Subpage>
  );
}
