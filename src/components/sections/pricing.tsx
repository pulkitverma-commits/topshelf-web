"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Download } from "lucide-react";
import { siteConfig } from "@/config/site";
import { DownloadButton } from "@/components/delight/download";
import { SectionHeading } from "@/components/ui/motion-primitives";

export function Pricing() {
  const { trial, monthly } = siteConfig.offers;
  const [day, setDay] = useState(1);
  const reduceMotion = useReducedMotion();
  const monthlyStep = day > trial.days;
  const steps = ["Day 1", "Day 2", "Day 3", "Then monthly"];

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="px-4 py-24 sm:px-8 sm:pb-32">
      <SectionHeading id="pricing-title" kicker="Pricing" center>
        Three days free. <b>{monthly.price} a month after.</b>
      </SectionHeading>
      <p className="mx-auto mt-5 max-w-[32rem] text-center text-[17px] text-muted">
        One {trial.days}-day free trial per account. The monthly plan is coming soon.
      </p>
      <div className="mx-auto mt-10 grid max-w-[860px] overflow-hidden rounded-[30px] border border-line bg-white md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
          <div>
            <h3 className="m-0 font-display text-2xl font-semibold">From trial to monthly</h3>
            <div role="group" aria-label="Trial timeline" className="mt-5 grid grid-cols-4 gap-1.5 sm:gap-2">
              {steps.map((label, i) => (
                <button type="button" key={label} aria-pressed={day === i + 1} onClick={() => setDay(i + 1)}
                  className="rounded-xl bg-[#f0effb] px-1 py-3 text-[11px] font-semibold text-ink transition-colors hover:bg-[#dedaff] aria-pressed:bg-[#433c93] aria-pressed:text-white sm:text-xs">
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div aria-live="polite" className="min-h-14">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={day} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.2 }} className="m-0 text-sm leading-relaxed text-muted">
                {monthlyStep ? <>The paid plan begins after the full trial, at <b>{monthly.price} USD per month</b>.</>
                  : <>Day {day} of {trial.days}. Explore TopShelf during your free trial.</>}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <div className="pricing-glow relative flex flex-col items-start gap-5 bg-[#11111a] p-6 text-white sm:p-8">
          <div>
            <p className="m-0 text-sm font-medium text-[#c6bbff]">Monthly plan · coming soon</p>
            <p className="m-0 mt-2 font-display text-5xl font-semibold tracking-[-.06em]">
              {monthly.price}<small className="ml-2 font-sans text-sm font-normal tracking-normal text-white/70">USD / month</small>
            </p>
          </div>
          <p className="m-0 text-sm leading-relaxed text-white/75">The current preview is available free for Mac and Windows.</p>
          <DownloadButton variant="light"><Download className="size-4" aria-hidden="true" /> Download Mac preview</DownloadButton>
          <a href="/download#windows" className="inline-flex items-center gap-1.5 text-sm font-medium text-white underline underline-offset-4">Windows installers <ArrowRight className="size-4" aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
