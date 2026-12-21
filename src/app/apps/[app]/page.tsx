import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleCheck } from "lucide-react";
import { Subpage } from "@/components/site/subpage";
import { appCategories, appIdeas, appPrice, appPriceLabel } from "@/config/app-catalog";
import { appDetails } from "@/config/app-details";
import { macApps } from "@/config/mac-apps";
import { AppLogo } from "../app-logo";
import { MacAppDetail, macAppMetadata } from "../mac-app-detail";

type Props = { params: Promise<{ app: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...macApps, ...appIdeas].map(({ id }) => ({ app: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { app: id } = await params;
  const macApp = macApps.find((entry) => entry.id === id);
  if (macApp) return macAppMetadata(macApp);
  const app = appIdeas.find((idea) => idea.id === id);
  if (!app) notFound();

  const title = `${app.name} for TopShelf`;
  const description = `${app.description} See what’s planned for the ${appPriceLabel} TopShelf add-on.`;
  return {
    title,
    description,
    alternates: { canonical: `/apps/${id}` },
    openGraph: { title, description, url: `/apps/${id}` },
  };
}

export default async function AppPage({ params }: Props) {
  const { app: id } = await params;
  const macApp = macApps.find((entry) => entry.id === id);
  if (macApp) return <MacAppDetail app={macApp} />;
  const app = appIdeas.find((idea) => idea.id === id);
  if (!app) notFound();

  const details = appDetails[id];
  const category = appCategories.find(({ id }) => id === app.category);
  if (!details || !category) throw new Error(`Incomplete catalog details for ${id}`);

  const related = appIdeas.filter((idea) => idea.category === app.category && idea.id !== id).slice(0, 3);
  return (
    <Subpage crumbs={[{ name: "TopShelf Apps", path: "/apps" }, { name: app.name, path: `/apps/${id}` }]}>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(290px,.46fr)]">
        <header
          className="flex h-full flex-col justify-center rounded-[30px] border border-line p-6 sm:p-10 lg:p-12"
          style={{ background: `linear-gradient(142deg, ${category.fill}, #fff 96%)` }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-18 shrink-0 place-items-center rounded-[21px] border border-white/80 bg-white shadow-[0_10px_24px_-16px_#25223b] sm:size-22">
              <AppLogo id={id} size={56} />
            </span>
            <span className="rounded-full border border-white bg-white/75 px-3 py-1.5 text-sm font-semibold" style={{ color: category.ink }}>{category.name}</span>
          </div>
          <h1 className="m-0 mt-6 break-words font-display text-[clamp(38px,6.4vw,72px)] font-semibold leading-[.99] tracking-[-.06em]">{app.name} <span className="text-[#575268]">for TopShelf</span></h1>
          <p className="m-0 mt-4 max-w-[530px] text-pretty text-[18px] leading-relaxed text-[#494657]">{app.description}</p>
          <a href={details.website} className="mt-5 inline-flex min-h-10 w-fit items-center gap-2 text-[15px] font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-current">
            {app.name} website <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </header>

        <aside aria-label="Price and availability" className="rounded-[30px] border border-line bg-white p-6 sm:p-8 lg:h-full">
          <p className="m-0 text-[14px] font-semibold text-[#51466e]">Planned release</p>
          <p className="m-0 mt-3 flex flex-wrap items-baseline gap-2">
            <span className="font-display text-[56px] font-semibold leading-none tracking-[-.065em]">{appPriceLabel}</span>
            <span className="text-[16px] text-muted">{appPrice.currency}</span>
          </p>
          <p className="m-0 mt-2 font-semibold">One-time purchase</p>
          <p className="m-0 mt-2.5 text-[15px] leading-relaxed text-muted">This price covers the TopShelf add-on. Service subscriptions or usage fees may apply separately.</p>
          <p className="m-0 mt-5 rounded-2xl bg-lavender px-4 py-3 text-[15px] leading-snug text-[#403864]">Purchasing and installation open when the app is released.</p>
        </aside>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,.46fr)] lg:gap-4">
        <section aria-labelledby="workflows" className="rounded-[26px] border border-line bg-white p-6 sm:p-8">
          <h2 id="workflows" className="m-0 font-display text-3xl font-semibold tracking-[-.04em]">What you’ll be able to do</h2>
          <ul className="m-0 mt-4 list-none divide-y divide-line p-0">
            {details.workflows.map((workflow) => (
              <li key={workflow} className="flex items-start gap-3 py-3.5 text-[17px] leading-snug text-[#3d3948]">
                <CircleCheck size={19} className="mt-0.5 shrink-0" color={category.ink} aria-hidden="true" />
                {workflow}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="setup" className="rounded-[26px] border border-line bg-white p-6 sm:p-8">
          <h2 id="setup" className="m-0 font-display text-3xl font-semibold tracking-[-.04em]">Setup</h2>
          <p className="m-0 mt-4 text-[15px] leading-relaxed text-[#494657]">Install the add-on from your app library inside TopShelf once it launches.</p>
          <p className="m-0 mt-2 text-[15px] leading-relaxed text-[#494657]">{details.requirement ?? `Connect your ${app.name} account or service if prompted.`}</p>
          <p className="m-0 mt-2 text-[15px] leading-relaxed text-muted">Supported TopShelf versions and platforms will be listed at launch.</p>
        </section>
      </div>

      <section aria-labelledby="more-apps" className="my-12 sm:my-16">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="more-apps" className="m-0 font-display text-2xl font-semibold tracking-[-.03em]">More in {category.name}</h2>
          <Link href="/apps#catalog" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-accent-deep hover:underline">
            <ArrowLeft size={16} aria-hidden="true" /> Back to all apps
          </Link>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
          {related.map((entry) => (
            <li key={entry.id}>
              <Link href={`/apps/${entry.id}`} prefetch={false} className="flex min-h-16 items-center gap-3 rounded-[18px] border border-line bg-white px-4 font-semibold hover:border-line-strong">
                <AppLogo id={entry.id} size={32} />
                <span className="flex-1">{entry.name}</span>
                <ArrowRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Subpage>
  );
}
