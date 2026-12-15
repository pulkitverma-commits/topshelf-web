"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  ArrowUpRight, ChevronDown, Download, LayoutGrid, Monitor, ShieldCheck,
  Sparkles, Tags, Layers3,
} from "lucide-react";
import { windowsRelease } from "@/config/windows-release";
import { Logo } from "@/components/ui/primitives";
import { DownloadButton } from "@/components/delight/download";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#features", label: "Features", Icon: Layers3 },
  { href: "/apps", label: "TopShelf Apps", Icon: LayoutGrid },
  { href: windowsRelease.downloadPage, label: "Windows", Icon: Monitor },
  { href: "/#whats-new", label: "What’s new", Icon: Sparkles },
  { href: "/#privacy", label: "Security", Icon: ShieldCheck },
  { href: "/#pricing", label: "Pricing", Icon: Tags },
];

type MenuState = "closed" | "hover" | "open";

export function Nav() {
  const pathname = usePathname();
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<MenuState>("closed");
  const surface = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menuVisible = menu !== "closed";
  const contextLabel = pathname === "/" ? "Home"
    : pathname.startsWith("/apps") ? "TopShelf Apps"
    : pathname.startsWith("/download") ? "Download" : "";

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  useEffect(() => {
    return () => clearTimeout(hoverTimer.current);
  }, []);

  useEffect(() => {
    if (!menuVisible) return;

    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !surface.current?.contains(event.target)) {
        clearTimeout(hoverTimer.current);
        setMenu("closed");
      }
    }

    function closeWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        clearTimeout(hoverTimer.current);
        setMenu("closed");
        trigger.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [menuVisible]);

  return (
    <header
      className={cn(
        "sticky top-0 z-[60] transition-[background-color,box-shadow] duration-300",
        scrolled && "bg-canvas/80 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl backdrop-saturate-150",
      )}
    >
      <motion.span
        aria-hidden="true"
        style={{ scaleX: scrollYProgress }}
        className={cn("absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent transition-opacity duration-300", scrolled ? "opacity-100" : "opacity-0")}
      />
      <div className="relative mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-2 px-4 sm:gap-6 sm:px-8">
        <a href="/" aria-label="TopShelf home" className="shrink-0 text-ink">
          <Logo />
        </a>
        <div className="flex shrink-0 items-center gap-1.5">
          <DownloadButton size="sm">
            <Download className="size-4" strokeWidth={1.8} aria-hidden="true" />
            <span className="hidden min-[380px]:inline">Download for Mac</span>
            <span className="min-[380px]:hidden">Download</span>
          </DownloadButton>
          <nav aria-label="Primary" className="size-11 min-[1000px]:size-0">
            <div
              ref={surface}
              data-navigation-state={menu}
              className={cn(
                "absolute top-3 right-4 z-10 bg-[image:var(--logo-gradient)] text-[#150b23] ring-1 ring-white/35 transition-[width,border-radius,box-shadow] duration-300 ease-smooth motion-reduce:transition-none sm:right-8",
                "min-[1000px]:top-0 min-[1000px]:right-auto min-[1000px]:left-1/2 min-[1000px]:-translate-x-1/2 min-[1000px]:rounded-t-none",
                menuVisible
                  ? "w-[calc(100%-2rem)] rounded-[21px] shadow-[0_22px_54px_-15px_#704add73] min-[640px]:w-[min(420px,calc(100%-4rem))] min-[1000px]:w-[672px]"
                  : "w-11 rounded-[13px] shadow-sm min-[1000px]:w-[246px] min-[1000px]:rounded-b-[18px]",
              )}
              onPointerEnter={(event) => {
                clearTimeout(hoverTimer.current);
                if (event.pointerType === "mouse" && menu === "closed" && matchMedia("(min-width:1000px) and (hover:hover)").matches) {
                  hoverTimer.current = setTimeout(() => setMenu("hover"), 180);
                }
              }}
              onPointerLeave={() => {
                clearTimeout(hoverTimer.current);
                if (menu === "hover" && !list.current?.contains(document.activeElement)) {
                  hoverTimer.current = setTimeout(() => setMenu("closed"), 150);
                }
              }}
            >
              <button
                ref={trigger}
                type="button"
                aria-expanded={menuVisible}
                aria-controls="topshelf-menu-links"
                className={cn(
                  "flex h-11 w-full items-center justify-center gap-2 rounded-[inherit] font-display text-xs font-semibold focus-visible:outline-[#211333] focus-visible:-outline-offset-4 min-[1000px]:h-12 min-[1000px]:justify-start min-[1000px]:px-4 min-[1000px]:text-[15px]",
                  menuVisible && "justify-start px-4",
                )}
                onClick={() => {
                  clearTimeout(hoverTimer.current);
                  setMenu((current) => current === "open" ? "closed" : "open");
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- existing brand mark */}
                <img src="/brand/logo-mark.png" width={21} height={21} alt="" className="hidden size-[21px] rounded-full bg-white/85 object-contain p-0.5 min-[1000px]:block" />
                {menu === "open" ? "Close" : "Menu"}
                {contextLabel && <span aria-hidden="true" className="ml-auto hidden max-w-28 truncate text-xs font-semibold min-[1000px]:block">{contextLabel}</span>}
                <ChevronDown size={14} aria-hidden="true" className={cn("ml-auto hidden motion-safe:transition-transform min-[1000px]:block", menuVisible && "block rotate-180", contextLabel && "min-[1000px]:ml-0")} />
              </button>
              <div
                id="topshelf-menu-links"
                ref={list}
                aria-hidden={!menuVisible}
                inert={!menuVisible}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-smooth motion-reduce:transition-none",
                  menuVisible ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
                onFocusCapture={() => {
                  if (menu === "hover") setMenu("open");
                }}
              >
                <div className="min-h-0 max-h-[calc(100dvh-78px)] overflow-auto overscroll-contain">
                  <ul className="m-0 grid list-none gap-1.5 px-2.5 pt-1 pb-2.5 min-[1000px]:grid-cols-3 min-[1000px]:gap-2 min-[1000px]:px-3 min-[1000px]:pb-3">
                    {LINKS.map(({ href, label, Icon }) => (
                      <li key={href}>
                        <a
                          href={href}
                          aria-current={href === pathname || (href === "/apps" && pathname.startsWith("/apps/")) ? "page" : undefined}
                          className="group flex min-h-12 items-center gap-2.5 rounded-xl border border-white/60 bg-white/85 p-2 pr-3 text-[15px] font-medium transition-colors hover:bg-white focus-visible:outline-[#38286c] focus-visible:-outline-offset-2 aria-[current=page]:border-[#38286c] min-[1000px]:min-h-[54px]"
                          onClick={() => {
                            clearTimeout(hoverTimer.current);
                            setMenu("closed");
                          }}
                        >
                          <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-[#ece5ff] text-[#432b70]">
                            <Icon size={17} strokeWidth={1.65} aria-hidden="true" />
                          </span>
                          <span className="flex-1">{label}</span>
                          <ArrowUpRight className="text-[#6b547e] group-hover:text-[#432b70]" size={14} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
