import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download, Laptop, CircleCheck } from "lucide-react";
import { Subpage } from "@/components/site/subpage";
import { macAppDownload, macAppRequirements, type MacApp } from "@/config/mac-apps";
import { siteConfig } from "@/config/site";
import { MacAppLogo } from "./mac-app-logo";

export function macAppMetadata(app: MacApp): Metadata {
  const title = `${app.name} for Mac`;
  const url = `/apps/${app.id}`;
  return {
    title,
    description: app.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: app.description,
      url,
      images: [app.id === "mappy" ? "/mappy-editor.png" : `/mac-app-icons/${app.id}.webp`],
    },
  };
}

export function MacAppDetail({ app }: { app: MacApp }) {
  const path = `/apps/${app.id}`;
  const isMappy = app.id === "mappy";
  const download = macAppDownload(app);

  return (
    <Subpage crumbs={[{ name: "TopShelf Apps", path: "/apps" }, { name: app.name, path }]}>
      <header
        className="mt-5 grid items-center gap-7 overflow-hidden rounded-[32px] border border-line p-6 sm:p-10 lg:grid-cols-[1fr_.85fr] lg:p-12"
        style={{ background: `radial-gradient(ellipse at 80% 18%, ${app.tint}, transparent 80%), linear-gradient(138deg, ${app.tint}, #fff 75%)` }}
      >
        <div>
          <p className="m-0 text-[14px] font-semibold text-[#4c4259]">{app.category} / Mac app</p>
          <h1 className="m-0 mt-4 text-balance font-display text-[clamp(44px,7vw,84px)] font-semibold leading-none tracking-[-.065em]">{app.name}</h1>
          <p className="m-0 mt-4 max-w-lg text-pretty text-[18px] leading-relaxed text-[#494657]">{app.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <a href={download} download className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#25223b] px-5 text-[15px] font-semibold text-white hover:bg-[#493c7c]">
              <Download size={17} aria-hidden="true" /> Download {app.name} for Mac
            </a>
            {isMappy && (
              <Link href="/mappy.html" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-white/80 px-5 text-[15px] font-semibold hover:bg-white">
                Open editor <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
          <p className="m-0 mt-3 text-[14px] text-[#51485b]">{macAppRequirements}</p>
        </div>
        {isMappy ? (
          <div className="relative">
            <Image src="/mappy-editor.png" alt="Mappy editing a Copenhagen map poster" width={1260} height={850} sizes="(min-width: 1024px) 540px, 100vw" priority className="h-auto w-full rounded-[16px] border border-line shadow-lg" />
            <div className="absolute bottom-3 left-3 rounded-[16px] bg-white/95 p-1.5 sm:bottom-4 sm:left-4">
              <MacAppLogo app={app} size={46} />
            </div>
          </div>
        ) : (
          <div className="flex min-h-44 items-center justify-center order-first lg:order-none">
            <MacAppLogo app={app} size={156} />
          </div>
        )}
      </header>

      <div className="mb-14 mt-6 grid items-start gap-4 lg:grid-cols-[1fr_.64fr]">
        <section aria-labelledby="app-features" className="rounded-[26px] border border-line bg-white p-6 sm:p-8">
          <h2 id="app-features" className="m-0 font-display text-3xl font-semibold tracking-[-.04em]">What you can do</h2>
          <ul className="m-0 mt-3 list-none divide-y divide-line p-0">
            {app.features.map(({ title, description }) => (
              <li key={title} className="flex items-start gap-3 py-3.5">
                <CircleCheck className="mt-0.5 shrink-0 text-accent-deep" size={19} aria-hidden="true" />
                <div>
                  <h3 className="m-0 font-display text-lg font-semibold">{title}</h3>
                  <p className="m-0 mt-1 text-[15px] leading-relaxed text-muted">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="app-setup" className="rounded-[26px] border border-line bg-white p-6 sm:p-8">
          <Laptop className="mb-3 text-accent-deep" size={25} aria-hidden="true" />
          <h2 id="app-setup" className="m-0 font-display text-3xl font-semibold tracking-[-.04em]">Install and get started</h2>
          <p className="m-0 mt-3 text-[15px] leading-relaxed text-muted">Open the downloaded DMG and drag {app.name} into Applications. This 0.1.0 preview runs on its own.</p>
          <p className="m-0 mt-3 text-[15px] leading-relaxed text-muted">{app.firstUse}</p>
          {isMappy && (
            <p className="m-0 mt-3 text-[15px] leading-relaxed text-muted">
              Mappy is also in <strong>All Apps</strong> in the <a href={siteConfig.links.dmg} className="font-semibold text-accent-deep hover:underline">TopShelf Mac preview</a>.
            </p>
          )}
          <Link href="/apps#mac-apps" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-accent-deep hover:underline">
            <ArrowLeft size={16} aria-hidden="true" /> All Mac apps
          </Link>
        </section>
      </div>
    </Subpage>
  );
}
