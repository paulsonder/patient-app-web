// How result values are rounded and written for people to read.
// The rules are documented in README.md ("Numbers in results"). Only what's
// shown on screen is rounded: flags, charts, the provider summary's data and the
// FHIR download all use the exact value the server sent.

import { localeTag } from "../i18n";

/** Decimal places in a number as it arrived (JSON can't keep trailing zeros, so 5.0 reads as 5). */
export function decimalsOf(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const [mantissa, exp] = n.toString().toLowerCase().split("e");
  const frac = mantissa.split(".")[1]?.length ?? 0;
  return Math.min(20, Math.max(0, frac - Number(exp ?? 0)));
}

/** Decimal places that give `sig` significant figures for this value (78.2445 → 1 for 3 figures). */
export function decimalsForSignificant(v: number, sig: number): number {
  if (v === 0 || !Number.isFinite(v)) return 0;
  return Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(v))));
}

const roundTo = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * How many decimals to show for a result value:
 * 1. never more than the value itself has;
 * 2. with a reference range: as many as the range's limits use, but at least 2 significant figures;
 *    without one: 3 significant figures;
 * 3. more if needed (up to rule 1) so rounding never moves the value onto the other side of a
 *    range limit, e.g. 99.4 against "70–99" shows as 99.4, not 99.
 */
export function displayDecimals(v: number, low?: number, high?: number): number {
  const own = decimalsOf(v);
  const limits = [low, high].filter((x): x is number => x !== undefined);
  const cap = limits.length
    ? Math.max(...limits.map(decimalsOf), decimalsForSignificant(v, 2))
    : decimalsForSignificant(v, 3);
  let d = Math.min(own, cap);
  const side = (x: number) => (high !== undefined && x > high ? 1 : low !== undefined && x < low ? -1 : 0);
  while (d < own && side(roundTo(v, d)) !== side(v)) d++;
  return d;
}

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * A number with exactly `decimals` places, in the current language's decimal separator and digits.
 * No thousands separators: lab values rarely need them, and "4.500" or "4,500" can be misread
 * as a decimal by someone used to the other convention.
 */
export function formatNumber(v: number, decimals: number, tag = localeTag()): string {
  const key = `${tag}|${decimals}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(tag, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false });
    formatters.set(key, f);
  }
  return f.format(v);
}

/** A result value rounded by the rules above and written for the current language. */
export const formatResult = (v: number, low?: number, high?: number) => formatNumber(v, displayDecimals(v, low, high));

/** A reference range limit, kept at the precision the lab sent. */
export const formatLimit = (v: number) => formatNumber(v, decimalsOf(v));

const NUMBER = /^-?\d+(?:\.\d+)?$/;
const RANGE = /^(-?\d+(?:\.\d+)?)–(-?\d+(?:\.\d+)?)$/;

/**
 * A result from a shared summary link, where values and ranges travel as text: rounded and
 * written by the same rules. Text that isn't a plain number (or "low–high") is left as it is.
 */
export function formatSharedResult(value: string, range: string): { value: string; range: string } {
  const m = RANGE.exec(range);
  const low = m ? Number(m[1]) : undefined;
  const high = m ? Number(m[2]) : undefined;
  return {
    value: NUMBER.test(value) ? formatResult(Number(value), low, high) : value,
    range: m ? `${formatLimit(low!)}–${formatLimit(high!)}` : range,
  };
}
