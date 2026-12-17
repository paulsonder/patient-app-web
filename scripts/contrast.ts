/** Prints every accessibility check for src/theme/theme.json. Run: npm run contrast (exits 1 if any fail). */
import { avatarColours, themes } from "../src/theme/tokens";
import { checkTheme } from "../src/theme/check";

const checks = checkTheme(themes, avatarColours);
for (const t of ["light", "dark"] as const) {
  console.log(`\n${t}`);
  for (const c of checks.filter((c) => c.theme === t)) console.log(`  ${!c.pass ? "FAIL" : c.ratio >= 7 ? "AAA " : "AA  "}  ${c.ratio.toFixed(2).padStart(5)}  (needs ${c.minimum})  ${c.label}`);
}
const failed = checks.filter((c) => !c.pass).length;
console.log(failed ? `\n${failed} check(s) failed.` : `\nAll ${checks.length} checks pass.`);
process.exit(failed ? 1 : 0);
