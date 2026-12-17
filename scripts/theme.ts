/**
 * Generates src/theme/theme.json from one brand colour, using Google's Material Color Utilities
 * (the standard Material 3 method), then checks it against src/theme/contrast-rules.json.
 *
 *   npm run theme -- "#7b1fa2"              write src/theme/theme.json (only if every check passes)
 *   npm run theme -- "#7b1fa2" --out x.json  write somewhere else to try it out
 *   npm run theme -- "#7b1fa2" --force       write even if a check fails
 *
 * The scheme is Material 3 "tonal spot", the standard Material 3 scheme. If a check fails at
 * Material's standard contrast, it tries the medium and then the high contrast level. The success
 * colour is a green shifted slightly towards the brand colour. Avatar colours are kept from the
 * current theme.json. Everything can be fine-tuned by hand in theme.json afterwards.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { argbFromHex, Blend, hexFromArgb, Hct, MaterialDynamicColors as C, SchemeTonalSpot, TonalPalette, type DynamicColor } from "@material/material-color-utilities";
import { readTheme, roleNames, type ColourRoles, type ThemeFile, type ThemeName } from "../src/theme/tokens";
import { checkTheme } from "../src/theme/check";

const args = process.argv.slice(2);
const seed = args.find((a) => /^#?[0-9a-f]{6}$/i.test(a));
const out = args.includes("--out") ? args[args.indexOf("--out") + 1]! : new URL("../src/theme/theme.json", import.meta.url).pathname;
if (!seed) {
  console.error('Give one brand colour, for example: npm run theme -- "#005eb8"');
  process.exit(2);
}
const source = argbFromHex(seed.startsWith("#") ? seed : `#${seed}`);
const SUCCESS_GREEN = argbFromHex("#2e7d32");

function roles(theme: ThemeName, contrastLevel: number): ColourRoles {
  const dark = theme === "dark";
  const s = new SchemeTonalSpot(Hct.fromInt(source), dark, contrastLevel);
  const hex = (c: DynamicColor) => hexFromArgb(c.getArgb(s));
  const success = TonalPalette.fromInt(Blend.harmonize(SUCCESS_GREEN, source));
  return {
    primary: hex(C.primary), onPrimary: hex(C.onPrimary),
    primaryContainer: hex(C.primaryContainer), onPrimaryContainer: hex(C.onPrimaryContainer),
    secondary: hex(C.secondary), onSecondary: hex(C.onSecondary),
    secondaryContainer: hex(C.secondaryContainer), onSecondaryContainer: hex(C.onSecondaryContainer),
    tertiaryContainer: hex(C.tertiaryContainer), onTertiaryContainer: hex(C.onTertiaryContainer),
    error: hex(C.error), errorContainer: hex(C.errorContainer), onErrorContainer: hex(C.onErrorContainer),
    successContainer: hexFromArgb(success.tone(dark ? 30 : 90)), onSuccessContainer: hexFromArgb(success.tone(dark ? 90 : 10)),
    // The main call-to-action is the standard Material 3 filled button: primary.
    primaryButton: hex(C.primary), onPrimaryButton: hex(C.onPrimary),
    // The app's layout puts white cards on a tinted page in light, and lighter cards on a dark page in dark.
    surface: hex(dark ? C.surface : C.surfaceContainer),
    surfaceContainer: hex(dark ? C.surfaceContainer : C.surfaceContainerLowest),
    surfaceContainerLow: hex(dark ? C.surfaceContainer : C.surfaceContainerLowest),
    surfaceContainerHigh: hex(C.surfaceContainerHigh), surfaceContainerHighest: hex(C.surfaceContainerHighest),
    onSurface: hex(C.onSurface), onSurfaceVariant: hex(C.onSurfaceVariant),
    outline: hex(C.outline), outlineVariant: hex(C.outlineVariant),
  };
}

const current = JSON.parse(readFileSync(new URL("../src/theme/theme.json", import.meta.url), "utf8")) as ThemeFile;
const group = (r: ColourRoles) => Object.fromEntries(roleNames.map((n) => [n, { $value: r[n] }]));
const build = (contrastLevel: number): ThemeFile & { $extensions?: unknown } => ({
  $description: current.$description,
  $extensions: { "org.patient-app.generator": { seed: hexFromArgb(source), scheme: "material-3-tonal-spot", contrastLevel, generated: new Date().toISOString().slice(0, 10) } },
  color: { $type: "color", light: group(roles("light", contrastLevel)), dark: group(roles("dark", contrastLevel)), avatar: current.color.avatar },
});
const check = (f: ThemeFile) => { const { themes, avatarColours } = readTheme(f); return checkTheme(themes, avatarColours); };

// Material 3's standard contrast levels: default, then medium, then high, until every check passes.
const LEVELS = [[0, "standard"], [0.5, "medium"], [1, "high"]] as const;
let file = build(0);
let checks = check(file);
let level: string = "standard";
for (const [value, name] of LEVELS) {
  file = build(value);
  checks = check(file);
  level = name;
  if (checks.every((c) => c.pass)) break;
}
const failed = checks.filter((c) => !c.pass);
for (const c of failed) console.log(`FAIL  ${c.theme}: ${c.label} is ${c.ratio.toFixed(2)}:1, needs ${c.minimum}:1`);
if (failed.length && !args.includes("--force")) {
  console.log(`\n${failed.length} check(s) failed even at high contrast, so nothing was written. Try another brand colour, or use --force and fix those colours in theme.json.`);
  process.exit(1);
}
writeFileSync(out, JSON.stringify(file, null, 2) + "\n");
console.log(`Wrote ${out} from ${hexFromArgb(source)} (Material 3 ${level} contrast): ${checks.length - failed.length} of ${checks.length} checks pass.`);
