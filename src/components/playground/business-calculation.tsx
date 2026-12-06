"use client";

import { useId, useState, type FormEvent } from "react";
import { Calculator } from "lucide-react";
import { calculateBusiness, type BusinessPreset } from "@/lib/business-calc";
import type { CalcEntry } from "@/lib/calc";

export function BusinessCalculation({ preset, onResult, onError, onClose }: {
  preset: BusinessPreset;
  onResult: (entry: CalcEntry) => void;
  onError: () => void;
  onClose: () => void;
}) {
  const errorId = useId();
  const [error, setError] = useState<{ message: string; field?: number }>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = preset.fields.map((label) => String(data.get(label) ?? "").trim());
    const result = calculateBusiness(preset, values);
    if ("error" in result) {
      setError({ message: result.error, field: result.field });
      if (result.field !== undefined) (form.elements.namedItem(preset.fields[result.field]) as HTMLInputElement | null)?.focus();
      onError();
      return;
    }

    setError(undefined);
    onResult({ expr: `${preset.label} (${values.join(" · ")})`, v: result.value, detail: result.detail });
  }

  return (
    <form className="calc-business-form" onSubmit={submit} noValidate>
      <div className="calc-business-heading">
        <h3>{preset.title}</h3>
        <button type="button" className="calc-tool calc-keypad-return" onClick={onClose} aria-label="Back to keypad">
          <Calculator size={17} aria-hidden="true" />
          <span>Keypad</span>
        </button>
      </div>
      <div className="calc-business-fields">
        {preset.fields.map((label, i) => (
          <label key={label}>
            <span>{label}</span>
            <input
              name={label}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              aria-invalid={error?.field === i || undefined}
              aria-describedby={error?.field === i ? errorId : undefined}
              onChange={() => setError(undefined)}
            />
          </label>
        ))}
      </div>
      {error && <p id={errorId} className="calc-business-error" role="alert">{error.message}</p>}
      <button type="submit" className="calc-business-submit">Calculate</button>
    </form>
  );
}
