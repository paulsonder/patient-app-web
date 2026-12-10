import { describe, expect, it } from "vitest";
import { contrastPairs, themes } from "./tokens";
import { contrast } from "./contrast";
import indexHtml from "../../index.html?raw";

describe.each(Object.entries(themes))("%s theme", (_, roles) => {
  it.each(contrastPairs)("%s on %s meets WCAG AA (4.5:1)", (fg, bg) => {
    expect(contrast(roles[fg], roles[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it("outlines and the main button stand out from the page (3:1)", () => {
    expect(contrast(roles.outline, roles.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(roles.primaryButton, roles.surface)).toBeGreaterThanOrEqual(3);
  });
});

it("the pre-load background in index.html matches the dark surface", () => {
  expect(indexHtml).toContain(`"${themes.dark.surface}"`);
});
