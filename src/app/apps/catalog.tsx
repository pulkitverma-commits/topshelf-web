"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, BriefcaseBusiness, CodeXml, Compass, FolderOpen, LayoutGrid, MessageCircle,
  Search, ShoppingBag, Sparkles, Wallet, X, Zap,
} from "lucide-react";
import { appCategories, appIdeas, appPriceLabel, featuredApps, type AppCategory } from "@/config/app-catalog";
import { AppLogo } from "./app-logo";

const categoryIcons = {
  productivity: BriefcaseBusiness, intelligence: Sparkles, finance: Wallet, commerce: ShoppingBag,
  communication: MessageCircle, design: FolderOpen, developer: CodeXml, automation: Zap, travel: Compass,
};

const showcase = {
  "zoho-books": {
    name: "Zoho Books",
    actions: ["Overdue invoices", "Payment status", "Draft invoice"],
  },
  stripe: {
    name: "Stripe",
    actions: ["Recent payments", "Payout activity", "Open disputes"],
  },
  claude: {
    name: "Claude",
    actions: ["Summarize selection", "Compare drafts", "Extract actions"],
  },
};

export function AppShowcase() {
  const [selected, setSelected] = useState<(typeof featuredApps)[number]["id"]>("zoho-books");
  const { name, actions } = showcase[selected];

  return (
    <div className="min-w-0">
      <div className="rounded-[26px] border border-white/90 bg-[#171621] p-4 text-white shadow-[0_26px_50px_-30px_#463678] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm text-[#ddd9eb]">
            <LayoutGrid size={16} strokeWidth={1.75} aria-hidden="true" /> TopShelf
          </span>
          <span className="text-xs text-[#bab3cb]">Concept preview</span>
        </div>
        <div key={selected} className="mt-4 rounded-2xl border border-white/10 bg-[#222131] p-4 motion-safe:animate-[app-preview-enter_.24s_ease-out]">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-white">
              <AppLogo id={selected} size={32} />
            </span>
            <div>
              <h2 className="m-0 font-display text-lg font-semibold">{name}</h2>
              <p className="m-0 text-[13px] text-[#bab3cb]">{featuredApps.find((app) => app.id === selected)?.line}</p>
            </div>
            <Link href={`/apps/${selected}`} prefetch={false} aria-label={`View ${name} details`} className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl px-2 text-[13px] text-[#ddd9eb] hover:bg-white/10 hover:text-white">
              Details <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ul className="m-0 mt-4 flex list-none flex-wrap gap-1.5 p-0">
            {actions.map((action) => (
              <li key={action} className="rounded-lg bg-white/7 px-2.5 py-1.5 text-[12px] text-[#ece8f8]">{action}</li>
            ))}
          </ul>
        </div>
      </div>
      <div role="group" aria-label="Choose an app preview" className="mt-3 flex flex-wrap gap-2">
        {featuredApps.map(({ id }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            onClick={() => setSelected(id)}
            className="min-h-10 rounded-full border border-line bg-white/75 px-3.5 text-[14px] text-[#3f394f] transition-colors hover:bg-white aria-pressed:border-[#352e51] aria-pressed:bg-[#352e51] aria-pressed:text-white"
          >
            {showcase[id].name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AppCatalog() {
  const [category, setCategory] = useState<AppCategory | "all">("all");
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  const groups = appCategories.filter((group) => category === "all" || group.id === category).map((group) => ({
    ...group,
    apps: appIdeas.filter((app) => {
      if (app.category !== group.id) return false;
      const text = `${app.name} ${group.name} ${app.description} ${app.searchTerms}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    }),
  })).filter((group) => group.apps.length > 0);
  const matchCount = groups.reduce((sum, group) => sum + group.apps.length, 0);

  return (
    <section id="catalog" aria-labelledby="catalog-heading" className="mt-14 scroll-mt-24 sm:mt-18">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 id="catalog-heading" className="m-0 font-display text-[clamp(28px,4vw,46px)] font-semibold leading-none tracking-[-.045em]">Explore the catalog</h2>
          <p className="m-0 mt-2.5 text-[15px] text-muted">Planned add-ons are {appPriceLabel} USD each as a one-time purchase at launch.</p>
        </div>
        <div className="flex min-h-12 w-full items-center gap-2 rounded-2xl border border-line bg-white px-3.5 text-muted focus-within:border-accent sm:w-[290px]">
          <Search size={19} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
          <label className="sr-only" htmlFor="app-catalog-search">Search the app catalog</label>
          <input
            id="app-catalog-search"
            type="search"
            placeholder="Search apps or workflows"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 py-2 text-[15px] text-ink outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && <button type="button" className="grid size-8 place-items-center rounded-full hover:bg-canvas" aria-label="Clear search" onClick={() => {
            setQuery("");
            document.getElementById("app-catalog-search")?.focus();
          }}><X size={16} aria-hidden="true" /></button>}
        </div>
      </div>
      <div role="group" aria-label="Filter by app category" className="mt-6 flex flex-wrap gap-2">
        {[{ id: "all" as const, name: "All apps" }, ...appCategories].map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={category === id}
            onClick={() => setCategory(id)}
            className="min-h-10 rounded-full border border-line bg-white px-3.5 text-[14px] transition-colors hover:bg-lavender aria-pressed:border-[#25223b] aria-pressed:bg-[#25223b] aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="m-0 mt-4 text-[14px] text-muted">{matchCount} {matchCount === 1 ? "app idea" : "app ideas"}</p>

      {matchCount === 0 && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6 text-[16px]">
          <p className="m-0">No apps match your search.</p>
          <button type="button" onClick={() => { setQuery(""); setCategory("all"); }} className="mt-3 font-semibold text-accent-deep hover:underline">Reset filters</button>
        </div>
      )}

      <div className="mt-7 flex flex-col gap-10">
        {groups.map((group) => {
          const Icon = categoryIcons[group.id];
          return (
            <section key={group.id} aria-labelledby={`category-${group.id}`}>
              <h3 id={`category-${group.id}`} className="m-0 mb-3.5 flex items-center gap-2.5 font-display text-[23px] font-semibold tracking-[-.025em]">
                <Icon size={20} color={group.ink} strokeWidth={1.85} aria-hidden="true" />
                {group.name}
              </h3>
              <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {group.apps.map((app) => (
                  <li key={app.id}>
                    <Link href={`/apps/${app.id}`} prefetch={false} className="group flex h-full items-start gap-3.5 rounded-[20px] border border-line bg-white p-4 transition-[border-color,transform,box-shadow] hover:border-line-strong hover:shadow-[0_12px_24px_-18px_#3f394f] motion-safe:hover:-translate-y-0.5">
                      <span className="grid size-12 shrink-0 place-items-center rounded-[14px] border border-line bg-white">
                        <AppLogo id={app.id} size={34} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="m-0 font-display text-[17px] font-semibold leading-tight">{app.name}</h4>
                          <span className="shrink-0 text-[15px] font-semibold text-[#28233f]">{appPriceLabel}</span>
                        </div>
                        <p className="m-0 mt-1 text-[14px] leading-snug text-[#55515d]">{app.description}</p>
                      </div>
                      <ArrowUpRight size={15} className="mt-0.5 shrink-0 text-muted transition-colors group-hover:text-accent-deep" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
