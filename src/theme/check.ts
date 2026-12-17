// Checks a theme against contrast-rules.json. Used by the tests, `npm run contrast` and
// `npm run theme`, and written to be reused by a theme-editing tool.
import { contrast } from "./contrast";
import { contrastRules, type ColourRoles, type ThemeName } from "./tokens";

export interface Check { theme: ThemeName; rule: "text" | "nonText" | "avatar"; label: string; ratio: number; minimum: number; pass: boolean }

export function checkTheme(themes: Record<ThemeName, ColourRoles>, avatars: Record<ThemeName, readonly (readonly [string, string])[]>): Check[] {
  const out: Check[] = [];
  for (const t of ["light", "dark"] as const) {
    const roles = themes[t];
    for (const rule of ["text", "nonText"] as const) {
      const { minimum, pairs } = contrastRules[rule];
      for (const [fg, bg] of pairs) {
        const ratio = contrast(roles[fg], roles[bg]);
        out.push({ theme: t, rule, label: `${fg} on ${bg}`, ratio, minimum, pass: ratio >= minimum });
      }
    }
    const { minimum, distinctFrom } = contrastRules.avatar;
    const bgs = avatars[t].map((a) => a[0]);
    avatars[t].forEach(([bg, fg], i) => {
      const ratio = contrast(fg, bg);
      const clash = bgs.indexOf(bg) !== i || distinctFrom.some((r) => roles[r] === bg);
      out.push({ theme: t, rule: "avatar", label: `avatar ${i + 1} (${bg})${clash ? " repeats another colour" : ""}`, ratio, minimum, pass: ratio >= minimum && !clash });
    });
  }
  return out;
}
