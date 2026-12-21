import type { Metadata } from "next";
import { ArrowDown, ArrowUpRight, CircleUserRound, Download, Map, ShoppingBag } from "lucide-react";
import { Subpage } from "@/components/site/subpage";
import { AppCatalog, AppShowcase } from "./catalog";

export const metadata: Metadata = {
  title: "TopShelf Apps",
  description: "Try Mappy and explore the planned TopShelf app catalog. Browse productivity, intelligence, finance, commerce, and developer app ideas, including Zoho Books, Stripe, and Claude.",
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
      <header className="relative isolate mt-5 grid items-center gap-10 overflow-hidden rounded-[30px] border border-line bg-[radial-gradient(ellipse_at_90%_6%,#e7edff,transparent_60%),radial-gradient(ellipse_at_48%_100%,#fce8e4,transparent_58%),linear-gradient(140deg,#f1efff,#fdfcfa_70%)] p-6 sm:gap-12 sm:rounded-[38px] sm:px-10 sm:py-12 lg:grid-cols-[1.08fr_1fr] lg:p-13">
        <div>
          <h1 className="m-0 text-balance font-display text-[clamp(49px,6.7vw,92px)] font-semibold leading-[.96] tracking-[-.07em]">TopShelf Apps</h1>
          <p className="m-0 mt-5 max-w-[385px] text-pretty text-[19px] leading-relaxed text-[#494657]">
            Bring the tools you use every day into your TopShelf island. Explore proposed apps for work, finance, AI, and more.
          </p>
          <a href="#catalog" className="mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#25223b] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#493c7c]">
            Browse app ideas <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
        <AppShowcase />
      </header>
      <section aria-labelledby="mappy-app" className="mt-10">
        <a href="/apps/mappy" className="flex flex-wrap items-center gap-4 rounded-[24px] border border-[#d7dfd2] bg-[#f1f5e9] p-5 hover:border-[#8fa992] sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#26453a] text-[#f0d5a4]"><Map size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="mappy-app" className="m-0 font-display text-[22px] font-semibold tracking-[-.035em]">Mappy</h2>
            <p className="m-0 mt-1 text-[14px] text-[#4c5a51]">Create map posters and wallpapers in your browser or on your Mac.</p>
          </div>
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#26453a]">View Mappy <ArrowUpRight size={16} aria-hidden="true" /></span>
        </a>
      </section>
      <AppCatalog />
      <section aria-labelledby="install-heading" className="my-16 rounded-[30px] border border-line bg-white p-6 sm:my-24 sm:p-10">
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
      </section>
    </Subpage>
  );
}
