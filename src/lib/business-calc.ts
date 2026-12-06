export const BUSINESS_PRESETS = [
  { id: "tax", label: "Tax", title: "Add sales tax", fields: ["Amount before tax", "Tax rate (%)"], detail: "Total including tax" },
  { id: "discount", label: "Discount", title: "Apply a discount", fields: ["Original price", "Discount (%)"], detail: "Price after discount" },
  { id: "margin", label: "Margin", title: "Gross profit margin", fields: ["Unit cost", "Selling price"], detail: "Gross margin (%)" },
  { id: "markup", label: "Markup", title: "Set a selling price", fields: ["Unit cost", "Markup (%)"], detail: "Price after markup" },
  { id: "breakEven", label: "Break-even", title: "Break-even quantity", fields: ["Fixed costs", "Cost per unit", "Price per unit"], detail: "Break-even units" },
] as const;

export type BusinessPreset = (typeof BUSINESS_PRESETS)[number];

export type BusinessResult = { value: number; detail: string } | { error: string; field?: number };

const HUNDRED_PERCENT = 10_000n;

// Amounts are stored in cents and percentages in hundredths of a percent.
function readHundredths(input: string) {
  const value = input.trim().replace(",", ".");
  if (!/^(?:\d{1,15}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return BigInt((whole || "0") + fraction.padEnd(2, "0"));
}

function roundDivide(value: bigint, divisor: bigint) {
  const half = divisor / 2n;
  return (value < 0n ? value - half : value + half) / divisor;
}

export function calculateBusiness(preset: BusinessPreset, inputs: string[]): BusinessResult {
  const values: bigint[] = [];
  for (const [i, label] of preset.fields.entries()) {
    const value = readHundredths(inputs[i] ?? "");
    if (value === null) {
      return { error: `Enter a valid ${label.toLowerCase()} with up to two decimal places.`, field: i };
    }
    values.push(value);
  }

  const [first, second, third] = values;
  let hundredths: bigint;
  switch (preset.id) {
    case "tax":
    case "markup":
      hundredths = roundDivide(first * (HUNDRED_PERCENT + second), HUNDRED_PERCENT);
      break;
    case "discount":
      if (second > HUNDRED_PERCENT) return { error: "Enter a discount between 0% and 100%.", field: 1 };
      hundredths = roundDivide(first * (HUNDRED_PERCENT - second), HUNDRED_PERCENT);
      break;
    case "margin":
      if (second === 0n) return { error: "Enter a selling price greater than zero.", field: 1 };
      hundredths = roundDivide((second - first) * HUNDRED_PERCENT, second);
      break;
    case "breakEven": {
      const contribution = third - second;
      if (contribution <= 0n) return { error: "The price per unit must exceed the cost per unit.", field: 2 };
      hundredths = ((first + contribution - 1n) / contribution) * 100n;
      break;
    }
  }

  const value = Number(hundredths) / 100;
  if (!Number.isFinite(value) || Math.abs(value) >= 1e15) return { error: "The result is too large to display." };
  return { value, detail: preset.detail };
}
