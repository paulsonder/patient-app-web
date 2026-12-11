import { describe, expect, it } from "vitest";
import { avatarColours, contrastPairs, themes } from "./tokens";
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

describe.each(Object.entries(avatarColours))("%s avatar colours", (_, pairs) => {
  it.each(pairs.map((p, i) => [i, ...p] as const))("avatar %i: initials %s on %s meet 7:1", (_i, bg, fg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(7);
  });
  it("every person gets a different colour, none of them a theme container colour", () => {
    const bgs = pairs.map((p) => p[0]);
    expect(new Set(bgs).size).toBe(bgs.length);
    const roles = themes[_ as keyof typeof themes];
    for (const c of [roles.primaryContainer, roles.secondaryContainer, roles.tertiaryContainer, roles.successContainer, roles.errorContainer]) expect(bgs).not.toContain(c);
  });
});
