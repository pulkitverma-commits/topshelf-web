import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, CircleUserRound, Download, ShoppingBag } from "lucide-react";
import { Subpage } from "@/components/site/subpage";
import { macApps, macAppDownload, macAppRequirements } from "@/config/mac-apps";
import { AppCatalog, AppShowcase } from "./catalog";
import { MacAppLogo } from "./mac-app-logo";

export const metadata: Metadata = {
  title: "TopShelf Apps",
  description: "Download nine standalone Mac apps from TopShelf, including Mappy, UnPDF, Colory, and Duplicate Finder. Explore planned TopShelf add-ons for work and more.",
  alternates: { canonical: "/apps" },
};

const steps = [
  { Icon: ShoppingBag, title: "Choose an app", description: "See what the app does, which platforms it supports, and its price before you buy." },
  { Icon: Download, title: "Install in TopShelf", description: "Open your app library in TopShelf and install the app from your account." },
  { Icon: CircleUserRound, title: "Connect your service", description: "Sign in to the service where required, then open the app from your TopShelf island." },
];

export default function TopShelfAppsPage() {
  return (
    <Subpage crumbs={[{ name: "TopShelf Apps", path: "/apps" }]}>
      <header className="relative isolate mt-5 overflow-hidden rounded-[30px] border border-line bg-[radial-gradient(ellipse_at_90%_6%,#e7edff,transparent_60%),radial-gradient(ellipse_at_48%_100%,#fce8e4,transparent_58%),linear-gradient(140deg,#f1efff,#fdfcfa_70%)] p-6 sm:rounded-[38px] sm:px-10 sm:py-12 lg:p-13">
        <h1 className="m-0 text-balance font-display text-[clamp(49px,6.7vw,92px)] font-semibold leading-[.96] tracking-[-.07em]">TopShelf Apps</h1>
        <p className="m-0 mt-5 max-w-xl text-pretty text-[19px] leading-relaxed text-[#494657]">
          Download Mac apps for everyday work, from compressing a PDF to making a map poster.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href="#mac-apps" className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#25223b] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#493c7c]">
            Browse Mac apps <ArrowDown size={16} aria-hidden="true" />
          </a>
          <a href="#catalog" className="inline-flex min-h-12 items-center rounded-full border border-line bg-white/70 px-5 text-[15px] font-semibold hover:bg-white">
            Planned add-ons
          </a>
        </div>
      </header>

      <section id="mac-apps" aria-labelledby="mac-apps-title" className="mt-10 scroll-mt-24 sm:mt-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="mac-apps-title" className="m-0 font-display text-[clamp(32px,4vw,45px)] font-semibold leading-none tracking-[-.04em]">Mac apps</h2>
          <p className="m-0 text-[14px] text-muted">{macAppRequirements}</p>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {macApps.map((app) => (
            <li key={app.id} className="group flex min-w-0 flex-col rounded-[24px] border border-line bg-white p-4 transition-colors hover:border-line-strong sm:p-5">
              <Link href={`/apps/${app.id}`} prefetch={false} className="flex flex-1 items-start gap-3 rounded-xl">
                <MacAppLogo app={app} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[12px] font-semibold text-muted">{app.category}</p>
                  <h3 className="m-0 mt-0.5 flex items-center justify-between gap-2 font-display text-[23px] font-semibold leading-tight tracking-[-.04em]">
                    {app.name}<ArrowUpRight size={16} className="shrink-0 text-muted group-hover:text-accent-deep" aria-hidden="true" />
                  </h3>
                  <p className="m-0 mt-2 text-[15px] leading-snug text-muted">{app.summary}</p>
                </div>
              </Link>
              <a href={macAppDownload(app)} download aria-label={`Download ${app.name} for Mac`} className="mt-4 inline-flex min-h-10 items-center gap-1.5 self-start rounded-full bg-canvas px-3.5 text-[13px] font-semibold text-ink hover:bg-lavender">
                <Download size={15} aria-hidden="true" /> Download for Mac
              </a>
            </li>
          ))}
        </ul>
      </section>
      <AppCatalog />
      <section aria-labelledby="install-heading" className="my-16 grid items-center gap-9 rounded-[30px] border border-line bg-white p-6 sm:my-24 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="install-heading" className="m-0 font-display text-3xl font-semibold tracking-[-.04em] sm:text-4xl">How purchases and installs will work</h2>
            <a href="/download" className="inline-flex items-center gap-2 text-sm font-semibold text-accent-deep hover:underline">
              Get TopShelf <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <ol className="m-0 mt-6 grid list-none gap-5 p-0 sm:grid-cols-3">
            {steps.map(({ Icon, title, description }) => (
              <li key={title} className="rounded-2xl bg-canvas p-5">
                <Icon className="mb-3 text-accent-deep" size={23} strokeWidth={1.8} aria-hidden="true" />
                <h3 className="m-0 font-display text-lg font-semibold">{title}</h3>
                <p className="m-0 mt-1 text-[15px] leading-relaxed text-muted">{description}</p>
              </li>
            ))}
          </ol>
        </div>
        <AppShowcase />
      </section>
    </Subpage>
  );
}
