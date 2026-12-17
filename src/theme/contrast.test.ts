import { describe, expect, it } from "vitest";
import { avatarColours, readTheme, themes, type ThemeFile } from "./tokens";
import { checkTheme } from "./check";
import themeFile from "./theme.json";

// Every rule in contrast-rules.json, for both themes and the avatar colours in theme.json.
describe("theme.json meets contrast-rules.json", () => {
  it.each(checkTheme(themes, avatarColours).map((c) => [c.theme, c.label, c] as const))("%s: %s", (_t, _l, c) => {
    expect(c.ratio, `${c.label} is ${c.ratio.toFixed(2)}:1, needs ${c.minimum}:1`).toBeGreaterThanOrEqual(c.minimum);
    expect(c.pass, c.label).toBe(true);
  });
});

describe("reading a theme file", () => {
  it("names the missing colour", () => {
    const broken = structuredClone(themeFile) as ThemeFile;
    delete (broken.color.dark as Record<string, unknown>).outline;
    expect(() => readTheme(broken)).toThrow("color.dark.outline");
  });
  it("rejects a colour that isn't a hex value", () => {
    const broken = structuredClone(themeFile) as ThemeFile;
    broken.color.light.primary = { $value: "blue" };
    expect(() => readTheme(broken)).toThrow("color.light.primary");
  });
});
