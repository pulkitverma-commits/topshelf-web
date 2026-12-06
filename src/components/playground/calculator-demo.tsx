"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Bebas_Neue } from "next/font/google";
import { ChartPie, Delete, History, ReceiptText, Scale, Tag, TrendingUp, Volume2, VolumeX } from "lucide-react";
import { useDelight } from "@/components/delight/delight-provider";
import { ERR_TEXT, emptyCalc, exprText, fmtNum, fromHistory, mainText, press, preview, type CalcEntry } from "@/lib/calc";
import { calculatorSound } from "@/lib/audio";
import { BUSINESS_PRESETS, type BusinessPreset } from "@/lib/business-calc";
import { cn } from "@/lib/utils";
import { BusinessCalculation } from "./business-calculation";

const numerals = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-calculator", display: "swap" });
const BUSINESS_ICONS = { tax: ReceiptText, discount: Tag, margin: ChartPie, markup: TrendingUp, breakEven: Scale };

const KEYS: { key: string; label?: string; tone?: string }[] = [
  { key: "C", label: "C, clear", tone: "function" },
  { key: "%", label: "% (Percent)", tone: "function" },
  { key: "⌫", label: "Delete last entry", tone: "function" },
  { key: "÷", label: "Divide", tone: "operator" },
  { key: "7" }, { key: "8" }, { key: "9" },
  { key: "×", label: "Multiply", tone: "operator" },
  { key: "4" }, { key: "5" }, { key: "6" },
  { key: "−", label: "Subtract", tone: "operator" },
  { key: "1" }, { key: "2" }, { key: "3" },
  { key: "+", label: "Add", tone: "operator" },
  { key: "0" }, { key: ".", label: "Decimal point" },
  { key: "±", label: "± (Change sign)", tone: "function" },
  { key: "=", label: "Equals", tone: "equals" },
];

const KEYMAP: Readonly<Record<string, string>> = {
  "+": "+", "-": "−", "*": "×", x: "×", X: "×", "/": "÷", "%": "%",
  "(": "(", ")": ")", ".": ".", ",": ".", Enter: "=", "=": "=",
  Backspace: "⌫", Delete: "C", c: "C", C: "C",
};

function Rolling({ text }: { text: string }) {
  return Array.from(text, (char, i) => {
    const slot = text.length - i;
    return /^\d$/.test(char) ? (
      <span key={`digit-${slot}`} className="roll">
        <span style={{ transform: `translateY(${-Number(char) * 1.15}em)` }}>
          {Array.from("0123456789", (digit) => <span key={digit}>{digit}</span>)}
        </span>
      </span>
    ) : <span key={`${char}-${slot}`}>{char}</span>;
  });
}

export function CalculatorDemo() {
  const { sound, setSound } = useDelight();
  const [calc, setCalc] = useState(emptyCalc);
  const [pressed, setPressed] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [preset, setPreset] = useState<BusinessPreset>();
  const businessId = useId();
  const [shine, setShine] = useState(0);
  const historyId = useId();
  const root = useRef<HTMLDivElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const current = useRef(calc);
  const calculating = useRef(false);
  const pressTimer = useRef<number | undefined>(undefined);
  const shineTimer = useRef<number | undefined>(undefined);

  const closePreset = useCallback(() => {
    setPreset(undefined);
    root.current?.querySelector<HTMLButtonElement>("[data-business-preset][aria-pressed='true']")?.focus();
  }, []);

  const shineResult = useCallback(() => {
    window.clearTimeout(shineTimer.current);
    setShine((event) => event + 1);
    shineTimer.current = window.setTimeout(() => setShine(0), 400);
  }, []);

  const hit = useCallback((key: string) => {
    const { state, result } = press(current.current, key);
    current.current = state;
    setCalc(state);

    if (sound) {
      calculatorSound(result === "equals" ? "result"
        : result !== "ok" ? "error"
        : /^[0-9.]$/.test(key) ? "key" : "control");
    }
    if (result === "equals") shineResult();

    window.clearTimeout(pressTimer.current);
    setPressed(key);
    pressTimer.current = window.setTimeout(() => setPressed(undefined), 130);
    setAnnouncement(result === "equals" ? `Result ${mainText(state)}` : result === "ok" ? "" : ERR_TEXT[result]);
  }, [shineResult, sound]);

  function showEntry(entry: CalcEntry, save: boolean) {
    const previous = current.current;
    const history = save ? [entry, ...previous.history].slice(0, 12) : previous.history;
    const state = fromHistory({ ...previous, history }, entry);
    current.current = state;
    setCalc(state);
    setAnnouncement([`Result ${mainText(state)}`, entry.detail].filter(Boolean).join(". "));
    if (save) {
      if (sound) calculatorSound("result");
      shineResult();
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Tab") calculating.current = false;
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = document.activeElement;
      const inside = root.current?.contains(target);
      if (historyOpen && event.key === "Escape" && inside) {
        event.preventDefault();
        setHistoryOpen(false);
        historyButton.current?.focus();
        return;
      }
      if (preset && !historyOpen && event.key === "Escape" && inside) {
        event.preventDefault();
        closePreset();
        return;
      }
      if (historyOpen || preset || (!inside && target !== document.body)) return;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "Enter" && target?.closest("button")
        && (!calculating.current || !target.closest("[data-calculator-key]"))) return;
      const key = /^\d$/.test(event.key) ? event.key : KEYMAP[event.key];
      if (!key) return;
      if (!inside) {
        const bounds = root.current?.getBoundingClientRect();
        if (!bounds || bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      }

      event.preventDefault();
      calculating.current = true;
      hit(key);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closePreset, historyOpen, hit, preset]);

  useEffect(() => () => {
    window.clearTimeout(pressTimer.current);
    window.clearTimeout(shineTimer.current);
  }, []);

  const result = preview(calc);
  const expression = calc.justEvaluated && calc.completedExpression
    ? calc.completedExpression
    : exprText(calc.tokens);
  const main = calc.error ? ERR_TEXT[calc.error] : mainText(calc);

  return (
    <div ref={root} className={cn("calc-demo", numerals.variable)}>
      <div className="calc-panel">
        <div className="calc-toolbar">
          <button
            ref={historyButton}
            type="button"
            className="calc-tool calc-history-toggle"
            aria-label="Calculation history"
            aria-expanded={historyOpen}
            aria-controls={historyId}
            data-tooltip="History"
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <History size={18} strokeWidth={2.25} aria-hidden="true" />
            <span>History</span>
          </button>
          <div className="calc-business-tools" role="group" aria-label="Business calculations">
            {BUSINESS_PRESETS.map((item) => {
              const Icon = BUSINESS_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  className="calc-tool calc-business-tool"
                  data-business-preset={item.id}
                  aria-label={item.label}
                  aria-pressed={!historyOpen && preset?.id === item.id}
                  aria-controls={businessId}
                  data-tooltip={item.label}
                  onClick={() => {
                    setPreset(preset?.id === item.id && !historyOpen ? undefined : item);
                    setHistoryOpen(false);
                  }}
                >
                  <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="calc-tool calc-sound"
            aria-label="Sound effects"
            aria-pressed={sound}
            data-tooltip={sound ? "Mute sound" : "Unmute sound"}
            onClick={() => setSound(!sound)}
          >
            {sound ? <Volume2 size={18} strokeWidth={2.25} aria-hidden="true" /> : <VolumeX size={18} strokeWidth={2.25} aria-hidden="true" />}
          </button>
        </div>

        <div className={cn("calc-display", calc.error && "has-error")}>
          {shine > 0 && <span key={shine} className="calc-glints" aria-hidden="true" />}
          <p className="calc-expression" title={expression || undefined}>
            {expression || " "}
            {calc.justEvaluated && calc.completedExpression && <span className="calc-equals"> =</span>}
          </p>
          <output
            aria-label="Calculator display"
            aria-live="off"
            className="calc-value"
            style={{ "--calc-digits": main.length } as CSSProperties}
          >
            <span className="sr-only">{main}</span>
            <span className="calc-number" aria-hidden="true">{calc.error ? main : <Rolling text={main} />}</span>
          </output>
          <p className="calc-preview">
            {calc.justEvaluated && calc.completedDetail
              ? calc.completedDetail
              : !calc.error && !calc.justEvaluated && calc.tokens.length > 1 && result !== null
                ? `= ${fmtNum(result)}`
                : " "}
          </p>
        </div>

        <div id={businessId} hidden={!preset || historyOpen} className="calc-business-content">
          {preset && (
            <BusinessCalculation
              key={preset.id}
              preset={preset}
              onResult={(entry) => showEntry(entry, true)}
              onError={() => { if (sound) calculatorSound("error"); }}
              onClose={closePreset}
            />
          )}
        </div>

        <div id={historyId} hidden={!historyOpen} className="calc-history">
          <h3>History</h3>
          {calc.history.length === 0 ? (
            <p className="mt-2 text-sm">No calculations yet.</p>
          ) : (
            <ol className="m-0 mt-2 space-y-1 p-0" aria-label="Past calculations">
              {calc.history.map((entry, i) => (
                <li key={`${entry.expr}-${i}`}>
                  <button
                    type="button"
                    className="calc-history-entry"
                    onClick={() => {
                      showEntry(entry, false);
                      setPreset(undefined);
                      setHistoryOpen(false);
                      historyButton.current?.focus();
                    }}
                  >
                    <span className="truncate">{entry.expr}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{fmtNum(entry.v)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="calc-keys" role="group" aria-label="Calculator keys" hidden={historyOpen || !!preset}>
          {KEYS.map(({ key, label, tone }) => (
            <button
              key={key}
              type="button"
              data-calculator-key={key}
              data-tone={tone}
              aria-label={label}
              className={cn("calc-key", pressed === key && "is-pressed")}
              onClick={(event) => {
                if (event.detail > 0) calculating.current = true;
                hit(key);
              }}
            >
              {key === "⌫" ? <Delete size={28} aria-hidden="true" /> : key}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">{announcement}</p>
      {shine > 0 && createPortal(<div key={shine} className="calc-shine" aria-hidden="true" />, document.body)}
    </div>
  );
}
