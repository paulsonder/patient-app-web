/** Prints the contrast of every checked colour pair in both themes. Run: npm run contrast */
import { contrastPairs, themes } from "../src/theme/tokens";
import { contrast } from "../src/theme/contrast";

for (const [name, roles] of Object.entries(themes)) {
  console.log(`\n${name}`);
  for (const [fg, bg] of contrastPairs) {
    const r = contrast(roles[fg], roles[bg]);
    console.log(`  ${r >= 7 ? "AAA" : r >= 4.5 ? "AA " : "FAIL"}  ${r.toFixed(2).padStart(5)}  ${fg} on ${bg}`);
  }
}
