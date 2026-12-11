import { describe, expect, it } from "vitest";
import { languages } from "../i18n";
import { decimalsOf, displayDecimals, formatNumber, formatSharedResult } from "./numbers";

describe("decimalsOf", () => {
  it("counts decimals as sent", () => {
    expect(decimalsOf(78)).toBe(0);
    expect(decimalsOf(5.4)).toBe(1);
    expect(decimalsOf(78.24450178609376)).toBe(14);
    expect(decimalsOf(1e-7)).toBe(7);
    expect(decimalsOf(1.5e-7)).toBe(8);
  });
});

describe("displayDecimals", () => {
  it("keeps the lab's own precision when it's reasonable", () => {
    expect(displayDecimals(5.4, 4, 6)).toBe(1);
    expect(displayDecimals(140, 135, 145)).toBe(0);
    expect(displayDecimals(0.45, 0, 1)).toBe(2); // at least 2 significant figures
  });
  it("caps synthetic precision to the reference range", () => {
    expect(displayDecimals(78.24450178609376, 70, 99)).toBe(0);
    expect(displayDecimals(5.43219, 4.0, 5.6)).toBe(1); // 5.6 has 1 decimal
  });
  it("uses 3 significant figures without a range", () => {
    expect(displayDecimals(78.24450178609376)).toBe(1);
    expect(displayDecimals(0.034567)).toBe(4);
    expect(displayDecimals(1234.56)).toBe(0);
  });
  it("never rounds a value onto the other side of a range limit", () => {
    expect(displayDecimals(99.4, 70, 99)).toBe(1); // 99 would look in range
    expect(displayDecimals(69.6, 70, 99)).toBe(1); // 70 would look in range
    expect(displayDecimals(99.04, 70, 99)).toBe(2);
    expect(displayDecimals(98.6, 70, 99)).toBe(0); // 99 is still in range
  });
});

describe("formatNumber by language", () => {
  // Every language's decimal separator and digits, from its Intl tag in `languages`.
  const expected: Record<string, string> = {
    en: "1234.5", de: "1234,5", es: "1234,5", fr: "1234,5", id: "1234,5", sw: "1234.5", pt: "1234,5",
    vi: "1234,5", tr: "1234,5", ru: "1234,5", hi: "1234.5", bn: "1234.5", zh: "1234.5", ja: "1234.5",
    ko: "1234.5", ar: "1234.5", fa: "1234.5", ur: "1234.5",
  };
  for (const l of languages) {
    it(`${l.code}: ${expected[l.code]}`, () => {
      // Arabic and Persian put their own decimal mark between Western digits; normalise it for the check.
      const out = formatNumber(1234.5, 1, l.intl ?? l.tag);
      expect(out.replace("٫", ".")).toBe(expected[l.code]);
      expect(out).toMatch(/^[0-9][0-9.,٫]*$/); // Western digits, no grouping
    });
  }
  it("pads to the decimals asked for", () => {
    expect(formatNumber(5, 1, "en")).toBe("5.0");
    expect(formatNumber(78.2445, 0, "de")).toBe("78");
  });
});

describe("formatSharedResult", () => {
  it("rounds shared values against their range and leaves text alone", () => {
    expect(formatSharedResult("78.24450178609376", "70–99")).toEqual({ value: "78", range: "70–99" });
    expect(formatSharedResult("Positive", "Negative")).toEqual({ value: "Positive", range: "Negative" });
  });
});

import { toResult } from "./mappers";

describe("toResult with sandbox-style values", () => {
  const obs = (value: number, range?: [number, number]): fhir4.Observation => ({
    resourceType: "Observation", status: "final", code: { text: "Glucose" },
    valueQuantity: { value, unit: "mg/dL" },
    ...(range ? { referenceRange: [{ low: { value: range[0] }, high: { value: range[1] } }] } : {}),
  });
  it("rounds for display but keeps the exact value", () => {
    const r = toResult(obs(78.24450178609376, [70, 99]));
    expect(r.display).toBe("78 mg/dL");
    expect(r.value).toBe(78.24450178609376);
    expect(r.flagCode).toBe("N");
  });
  it("uses 3 significant figures without a range", () => {
    expect(toResult(obs(78.24450178609376)).display).toBe("78.2 mg/dL");
  });
  it("keeps a borderline value on the right side of the limit", () => {
    const r = toResult(obs(99.4, [70, 99]));
    expect(r.display).toBe("99.4 mg/dL");
    expect(r.flagCode).toBe("H");
  });
});
