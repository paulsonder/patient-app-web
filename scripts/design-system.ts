/**
 * Generates public/design-system.html from the app's own tokens, so the page
 * can't drift from the code. Run: npm run design-system (also runs on build).
 */
import { writeFileSync } from "node:fs";
import { avatarColours, contrastPairs, themes, typeScale, type ColourRoles } from "../src/theme/tokens";
import { contrast } from "../src/theme/contrast";

const colours = themes.light;
import { symbols, type SymbolName } from "../src/theme/symbols";

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
const label = (s: string) => s.replace(/([A-Z])/g, " $1").replace(/^./, (m) => m.toUpperCase());

const cssVars = (roles: ColourRoles) => Object.entries(roles).map(([k, v]) => `--${kebab(k)}:${v};`).join("");

const svg = (name: SymbolName, size = 24) => `<svg viewBox="0 -960 960 960" width="${size}" height="${size}" aria-hidden="true"><path d="${symbols[name].d}" fill="currentColor"/></svg>`;

const roleGroups: [string, (keyof ColourRoles)[]][] = [
  ["Primary", ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "primaryButton", "onPrimaryButton"]],
  ["Secondary & tertiary", ["secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer", "tertiaryContainer", "onTertiaryContainer"]],
  ["Status", ["error", "errorContainer", "onErrorContainer", "successContainer", "onSuccessContainer"]],
  ["Surfaces", ["surface", "surfaceContainer", "surfaceContainerLow", "surfaceContainerHigh", "surfaceContainerHighest"]],
  ["Text & lines", ["onSurface", "onSurfaceVariant", "outline", "outlineVariant"]],
];
const inkFor = (k: keyof ColourRoles): keyof ColourRoles => {
  if (k === "onPrimary") return "primary";
  if (k === "onSecondary") return "secondary";
  if (k === "onPrimaryButton") return "primaryButton";
  if (k.startsWith("on")) return "surface";
  const on = ("on" + k[0].toUpperCase() + k.slice(1)) as keyof ColourRoles;
  if (on in colours) return on;
  if (k.startsWith("surface") || k.startsWith("outline")) return "onSurface";
  return "onPrimary";
};
const usage: Partial<Record<keyof ColourRoles, string>> = {
  primary: "Links, text buttons, focus",
  primaryButton: "Main call to action",
  secondaryContainer: "Next appointment card, active nav indicator",
  primaryContainer: "Info chips",
  secondary: "Selected filter chip",
  tertiaryContainer: "Warning chips",
  error: "Destructive actions, out-of-range marker",
  errorContainer: "High-risk / high result chips",
  successContainer: "Active / normal chips",
  surface: "Page background",
  surfaceContainerLow: "Cards",
  surfaceContainerHigh: "Icon bubbles, neutral chips, switcher pill",
  outlineVariant: "Dividers, card outlines",
  onSurface: "Primary text",
  onSurfaceVariant: "Secondary text, icons",
};

const swatches = roleGroups.map(([g, keys]) => `
  <h3>${g}</h3>
  <div class="swatches">${keys.map((k) => `
    <figure class="swatch">
      <div class="chip-colour" style="background:var(--${kebab(k)});color:var(--${kebab(inkFor(k))})">Aa</div>
      <figcaption><b>${label(k)}</b><code>--${kebab(k)}</code><span class="hex">Light ${themes.light[k]} · Dark ${themes.dark[k]}</span>${usage[k] ? `<small>${usage[k]}</small>` : ""}</figcaption>
    </figure>`).join("")}
  </div>`).join("");

const grade = (r: number) => `<span class="status ${r >= 7 ? "aaa" : "s-info"}">${r.toFixed(1)}:1 ${r >= 7 ? "AAA" : "AA"}</span>`;
const AVATAR_NAMES = ["Violet", "Teal", "Magenta", "Orange", "Lime", "Indigo"];
const avatarVars = (t: "light" | "dark") => avatarColours[t].map(([bg, fg], i) => `--avatar-${i}:${bg};--on-avatar-${i}:${fg}`).join(";");
const avatarSwatches = avatarColours.light.map((_, i) => `<figure class="av"><span class="avatar" style="background:var(--avatar-${i});color:var(--on-avatar-${i})">${["JD", "LD", "GD", "AB", "CE", "FG"][i]}</span><figcaption><b>${AVATAR_NAMES[i]}</b><span class="hex">Light ${avatarColours.light[i]![0]} / ${avatarColours.light[i]![1]} · Dark ${avatarColours.dark[i]![0]} / ${avatarColours.dark[i]![1]}</span><small>${grade(contrast(avatarColours.light[i]![1], avatarColours.light[i]![0]))} light · ${grade(contrast(avatarColours.dark[i]![1], avatarColours.dark[i]![0]))} dark</small></figcaption></figure>`).join("");
const contrastRows = contrastPairs.map(([fg, bg]) => `<tr><td>${label(fg)} on ${label(bg)}</td><td>${grade(contrast(themes.light[fg], themes.light[bg]))}</td><td>${grade(contrast(themes.dark[fg], themes.dark[bg]))}</td></tr>`).join("");

const typeRows = Object.entries(typeScale).map(([k, t]) => `
  <tr><td><code>${k}</code></td><td>${t.fontSize} / ${t.lineHeight} · ${t.fontWeight === 500 ? "Medium" : "Regular"}</td>
  <td style="font-size:${t.fontSize}px;line-height:${t.lineHeight};font-weight:${t.fontWeight}">Your next appointment is on Saturday</td></tr>`).join("");

const iconTiles = (Object.keys(symbols) as SymbolName[]).map((k) => `<figure class="icon">${svg(k)}<figcaption>${label(k)}<small>${symbols[k].symbol}</small></figcaption></figure>`).join("");

const row = (icon: SymbolName, tone: string, title: string, sub: string, trailing = "") => `
  <div class="row"><span class="bubble ${tone}">${svg(icon, 20)}</span><span class="row-text"><span class="t">${title}</span><span class="s">${sub}</span></span>${trailing}<span class="chev">${svg("ChevronRight")}</span></div>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design system · FHIR patient app</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{${cssVars(themes.light)};${avatarVars("light")};color-scheme:light}
[data-theme="dark"]{${cssVars(themes.dark)};${avatarVars("dark")};color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;font-family:"Noto Sans",system-ui,sans-serif;background:var(--surface);color:var(--on-surface);font-size:14px;line-height:20px}
a{color:var(--primary)}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--on-surface-variant)}
header.top{position:sticky;top:0;z-index:5;background:var(--surface);border-bottom:1px solid var(--outline-variant)}
.wrap{max-width:1100px;margin:0 auto;padding:0 24px}
.top .wrap{display:flex;align-items:center;gap:16px;min-height:64px}
.top h1{font-size:22px;line-height:28px;font-weight:400;margin:0;flex:1}
.top nav a{margin-right:16px;text-decoration:none;font-weight:500}
section{padding:40px 0 8px}
h2{font-size:28px;line-height:36px;font-weight:400;margin:0 0 8px}
h3{font-size:16px;line-height:24px;font-weight:500;margin:24px 0 12px}
p.lead{color:var(--on-surface-variant);max-width:720px;margin:0 0 16px}
.card{background:var(--surface-container-low);border-radius:16px;padding:8px 0;overflow:hidden}
.card > .title{display:flex;align-items:center;font-size:16px;line-height:24px;font-weight:500;margin-bottom:4px;padding:8px 16px 0}
.card > .title span{flex:1}
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px}
.swatch{margin:0;background:var(--surface-container-low);border:1px solid var(--outline-variant);border-radius:12px;overflow:hidden}
.chip-colour{height:80px;padding:12px;font-weight:500;font-size:16px}
.swatch figcaption{padding:10px 12px 12px;display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:16px}
.swatch b{font-weight:500;font-size:13px}
.swatch small{color:var(--on-surface-variant)}
.hex{color:var(--on-surface-variant)}
table{width:100%;border-collapse:collapse;background:var(--surface-container-low);border-radius:16px;overflow:hidden}
td{padding:12px 16px;border-bottom:1px solid var(--outline-variant);vertical-align:middle}
tr:last-child td{border-bottom:0}
td:first-child{width:160px}td:nth-child(2){width:200px;color:var(--on-surface-variant);font-size:12px}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}
.spec{font-size:12px;color:var(--on-surface-variant);margin-top:8px}
.row{display:flex;align-items:center;gap:16px;padding:12px 16px;position:relative}
.row + .row::before{content:"";position:absolute;top:0;right:0;left:72px;border-top:1px solid var(--outline-variant)}
.row:hover{background:color-mix(in srgb,var(--on-surface) 4%,transparent)}
.row-text{flex:1;display:flex;flex-direction:column}.row-text .t{font-size:16px;line-height:24px}.row-text .s{color:var(--on-surface-variant)}
.chev{color:var(--on-surface-variant);display:flex}
.bubble{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;background:var(--surface-container-high);color:var(--on-surface-variant)}
.bubble.accent{background:var(--secondary-container);color:var(--on-secondary-container)}
.bubble.alert{background:var(--error-container);color:var(--on-error-container)}
.status{display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:8px;font-size:12px;font-weight:500}
.s-error{background:var(--error-container);color:var(--on-error-container)}
.s-success{background:var(--success-container);color:var(--on-success-container)}
.s-info{background:var(--primary-container);color:var(--on-primary-container)}
.s-emphasis{background:var(--primary);color:var(--on-primary)}
.s-warning{background:var(--tertiary-container);color:var(--on-tertiary-container)}
.s-neutral{background:var(--surface-container-high);color:var(--on-surface-variant)}
.filter{display:inline-flex;align-items:center;height:32px;padding:0 16px;border-radius:8px;font-size:14px;font-weight:500;letter-spacing:.1px;border:1px solid var(--outline);color:var(--on-surface);background:transparent}
.filter.on{background:var(--secondary);border-color:var(--secondary);color:var(--on-secondary)}
.flex{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:999px;font:inherit;font-weight:500;border:0;cursor:pointer;text-decoration:none}
.btn svg{width:20px;height:20px}
.btn-primary{background:var(--primary-button);color:var(--on-primary-button)}
.btn-tonal{background:var(--secondary-container);color:var(--on-secondary-container)}
.btn-text{background:transparent;color:var(--primary)}
.btn-outlined{background:transparent;color:var(--primary);border:1px solid var(--outline)}
.appt{background:var(--secondary-container);color:var(--on-secondary-container);border-radius:16px;padding:20px}
.appt .h{display:flex;align-items:center;font-weight:500;font-size:16px;line-height:24px}.appt .h > span:first-child{flex:1}
.appt .when{font-size:24px;line-height:32px;margin:12px 0}
.appt .info{display:flex;gap:32px;flex-wrap:wrap;color:var(--on-surface-variant)}
.appt .info span{display:flex;gap:12px;align-items:center}.appt svg{width:20px;height:20px}
.navbar{display:flex;background:var(--surface-container);border-radius:16px;height:80px;align-items:center;justify-content:space-around;border:1px solid var(--outline-variant)}
.nav-item{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--on-surface-variant)}
.nav-item .ind{width:64px;height:32px;border-radius:16px;display:grid;place-items:center}
.nav-item.on{color:var(--on-surface)}.nav-item.on .ind{background:var(--secondary-container);color:var(--on-secondary-container)}
.pill{display:inline-flex;align-items:center;gap:8px;background:var(--surface-container-high);border-radius:28px;padding:4px 12px 4px 4px}
.avatar{width:40px;height:40px;border-radius:50%;background:var(--avatar-0);color:var(--on-avatar-0);display:grid;place-items:center;font-weight:500;font-size:16px}
.avs{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.av{margin:0;display:flex;gap:12px;align-items:center}.av figcaption{display:flex;flex-direction:column;font-size:12px}.av .hex{color:var(--on-surface-variant)}
.pill .n{font-weight:500;display:block}.pill .k{font-size:12px;color:var(--on-surface-variant)}
.note{display:flex;gap:12px;color:var(--on-surface-variant)}.note svg{width:20px;height:20px;flex-shrink:0}
.icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px}
.icon{margin:0;background:var(--surface-container-low);border-radius:12px;padding:16px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--on-surface-variant);text-align:center;font-size:12px}
.icon small{display:block;font-size:10px;opacity:.8}
.pagehead{display:flex;align-items:center;gap:16px}.pagehead .tt{flex:1}.pagehead h4{font-size:28px;line-height:36px;font-weight:400;margin:0}.pagehead p{margin:0;color:var(--on-surface-variant)}
.tokens td:first-child{width:200px;font-weight:500}.tokens td:nth-child(2){width:auto;font-size:14px;color:var(--on-surface)}
ul.rules{max-width:760px;padding-left:20px;margin:0}ul.rules li{margin-bottom:6px}
@media (max-width:760px){.top nav{display:none}.wrap{padding:0 16px}td:nth-child(2){width:auto}}
.toggle{display:inline-flex;border:1px solid var(--outline);border-radius:999px;overflow:hidden}.toggle button{font:inherit;font-weight:500;border:0;background:transparent;color:var(--on-surface);padding:0 16px;min-height:40px;cursor:pointer}.toggle button[aria-pressed="true"]{background:var(--secondary-container);color:var(--on-secondary-container)}
.aaa{color:var(--on-success-container);background:var(--success-container)}
footer{padding:48px 0;color:var(--on-surface-variant);font-size:12px}
</style>
</head>
<body>
<header class="top"><div class="wrap">
  <h1>Design system</h1>
  <nav><a href="#colour">Colour</a><a href="#contrast">Contrast</a><a href="#type">Type</a><a href="#shape">Shape</a><a href="#components">Components</a><a href="#icons">Icons</a></nav>
  <div class="toggle" role="group" aria-label="Theme"><button type="button" data-set="light" aria-pressed="true">Light</button><button type="button" data-set="dark" aria-pressed="false">Dark</button></div>
</div></header>
<main class="wrap">
<section>
  <h2>FHIR patient app</h2>
  <p class="lead">Material 3 colour roles and type scale, set in Noto Sans. This page is generated from <code>src/theme/tokens.ts</code> and <code>src/theme/symbols.ts</code>, the same files the app uses, and mirrors the “Theme” variables in Figma (file “App”).</p>
  <p class="lead"><a href="/">Open the app</a> · <a href="https://github.com/paulsonder/patient-app-web">Source on GitHub</a></p>
</section>

<section id="colour">
  <h2>Colour</h2>
  <p class="lead">Two themes, light and dark, built from the same Material 3 colour roles. Components only use roles, never raw hex, so every screen works in both. Each role is paired with its “on” colour for text and icons on top of it. The app follows the device setting by default; people can pick light or dark in Settings. Use the toggle at the top to see this page in either theme.</p>
  ${swatches}
  <h3>Avatars</h3>
  <p class="lead">Each person on an account gets their own avatar colour, in list order (you first), from a set kept away from the theme’s blue, amber, green and red, so an avatar never looks like a card, status or button. Six people get six different colours. Initials meet AAA (7:1) in both themes.</p>
  <div class="avs">${avatarSwatches}</div>
</section>

<section id="contrast">
  <h2>Contrast</h2>
  <p class="lead">Every pairing of text and background used in the app meets WCAG 2.2 AA (4.5:1) in both themes; most reach AAA (7:1). Outlines and the main button stand out from the page by at least 3:1. These ratios are checked by the test suite, so a colour change that breaks one fails the build.</p>
  <table class="tokens">
    <tr><td>Text on background</td><td><b>Light</b></td><td><b>Dark</b></td></tr>
    ${contrastRows}
  </table>
</section>

<section id="type">
  <h2>Typography</h2>
  <p class="lead">Noto Sans, Material 3 type scale. Page titles use Headline medium (28px desktop, 24px phone); card titles Title medium; list titles Body large; secondary text Body medium in On surface variant.</p>
  <table>${typeRows}</table>
</section>

<section id="shape">
  <h2>Shape, spacing &amp; layout</h2>
  <table class="tokens">
    <tr><td>Cards</td><td>16px corners · 16px padding · Surface container low · no shadow</td></tr>
    <tr><td>List cards</td><td>Flush: rows run edge to edge (8px top and bottom padding), so hover states and dividers reach the card edge; the title keeps 16px padding</td></tr>
    <tr><td>Status chips</td><td>24px tall · 8px corners · Label medium</td></tr>
    <tr><td>Filter chips</td><td>32px tall · 8px corners · Label large · 16px side padding</td></tr>
    <tr><td>Buttons</td><td>Fully rounded · 40px min height (48px in the appointment card) · 16px side padding</td></tr>
    <tr><td>List rows</td><td>12px vertical padding · 16px side padding · 40px icon bubble · 16px gap</td></tr>
    <tr><td>Dividers</td><td>M3 inset: 1px Outline variant, starting at the row text (72px with an icon, 16px without)</td></tr>
    <tr><td>Page header</td><td>32px above (24px phone) · title + subtitle · person switcher on the right · 24px to first card</td></tr>
    <tr><td>Grid</td><td>Content max 1100px, centred · 16px gaps between cards · 8px spacing unit</td></tr>
    <tr><td>Navigation</td><td>Phone: bottom bar, 80px · 900–1199px: 96px navigation rail · 1200px and wider: 256px expanded navigation rail (icon and label side by side, full-width active indicator)</td></tr>
  </table>
</section>

<section id="components">
  <h2>Components</h2>
  <div class="grid">
    <div>
      <h3>Page header</h3>
      <div class="pagehead"><div class="tt"><h4>My care</h4><p>John Doe · from Demo District Hospital</p></div>
      <span class="pill"><span class="avatar">JD</span><span><span class="n">John Doe</span><span class="k">Switch person</span></span>${svg("ExpandMore")}</span></div>
      <p class="spec">Every page. Back arrow sits before the title on subpages.</p>
    </div>
    <div>
      <h3>Next appointment</h3>
      <div class="appt"><div class="h"><span>Next appointment</span><span class="status s-emphasis">In 3 days</span></div>
      <div class="when">Sat, Dec 12 · 10:00–10:30</div>
      <div class="info"><span>${svg("Person")}Dr. John Cooper Clarke · General medicine</span><span>${svg("Place")}Acme District Hospital</span></div>
      <div class="flex" style="margin-top:12px"><a class="btn" style="color:var(--on-secondary-container)">${svg("Place")}Directions</a><a class="btn" style="color:var(--on-secondary-container)">${svg("CalendarMonth")}Add to calendar</a></div></div>
    </div>
    <div>
      <h3>Card with list</h3>
      <div class="card"><div class="title"><span>Important to know</span></div>
        ${row("Warning", "alert", "Penicillin allergy", "Anaphylaxis", '<span class="status s-error">High risk</span>')}
        ${row("Assignment", "", "Type 2 diabetes", "Since March 2024", '<span class="status s-info">Active</span>')}
        ${row("Medication", "", "Metformin 500 mg", "1 tablet twice a day with food")}
      </div>
      <p class="spec">Section titles sit above cards (Title medium, 16px below). Rows show a hover state and inset dividers.</p>
    </div>
    <div>
      <h3>Navigation list</h3>
      <div class="card">
        ${row("CalendarMonth", "accent", "Appointments", "2 upcoming · 1 past")}
        ${row("Medication", "accent", "Prescriptions", "2 active · 1 past")}
        ${row("Referral", "accent", "Referrals", "1 open · 1 closed")}
      </div>
      <p class="spec">Used for “All records” and “Access health services”. Accent icon bubbles.</p>
    </div>
    <div>
      <h3>Chips</h3>
      <div class="flex"><span class="status s-error">High risk</span><span class="status s-success">Normal</span><span class="status s-info">Active</span><span class="status s-warning">Unconfirmed</span><span class="status s-neutral">Completed</span></div>
      <p class="spec">Status chips: small, not interactive. On a tonal card (the Next appointment card) a chip uses filled Primary instead, so it stays visible.</p>
      <div class="flex" style="margin-top:16px"><span class="filter on">All</span><span class="filter">Out of range</span></div>
      <p class="spec">Filter chips: 32px, the only large chips.</p>
    </div>
    <div>
      <h3>Buttons</h3>
      <div class="flex"><button class="btn btn-primary">Continue</button><button class="btn btn-tonal">${svg("Download")}Download summary (PDF)</button><button class="btn btn-outlined">${svg("QrCode")}Share summary with provider</button><button class="btn btn-text">View all</button></div>
      <p class="spec">Filled green for the main action (sign in), tonal for secondary actions, outlined where a tonal button would sit next to a tonal card (Share summary under the Next appointment card), text for links in card headers (“View all”, with the full destination in its accessible name).</p>
    </div>
    <div>
      <h3>Navigation bar</h3>
      <div class="navbar">
        <span class="nav-item on"><span class="ind">${svg("MyCare")}</span>My care</span>
        <span class="nav-item"><span class="ind">${svg("MedicalHistory")}</span>Medical history</span>
        <span class="nav-item"><span class="ind">${svg("Inbox")}</span>Inbox</span>
      </div>
      <p class="spec">Three destinations. Same items and icons on the navigation rail and the expanded rail on desktop.</p>
    </div>
    <div>
      <h3>Note</h3>
      <div class="note">${svg("Info")}<span>Recorded by Demo District Hospital. If something is missing or wrong, tell your care team.</span></div>
      <p class="spec">Provenance and read-only hints, Body medium, On surface variant.</p>
    </div>
  </div>
</section>

<section id="icons">
  <h2>Icons</h2>
  <p class="lead">Material Symbols Rounded, outlined (weight 400), 24px. Generated into <code>src/theme/symbols.ts</code> by <code>npm run icons</code>; add a name in <code>scripts/build-icons.ts</code> to use a new one. Icons take their colour from the role around them.</p>
  <div class="icons">${iconTiles}</div>
</section>

<section>
  <h2>Principles</h2>
  <ul class="rules">
    <li>Read-only: the app shows what the provider recorded and says so; it never edits clinical data.</li>
    <li>Plain language first; codes (SNOMED CT, LOINC) stay behind the scenes.</li>
    <li>Colour is never the only signal: chips always carry a word (“High”, “Active”).</li>
    <li>Everything not shared by a provider shows a clear “not shared by your provider” state, not an error.</li>
  </ul>
</section>
<footer>Generated by <code>npm run design-system</code> from the app’s tokens. Don’t edit this file by hand.</footer>
</main>
<script>
  document.querySelectorAll("[data-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.documentElement.dataset.theme = b.dataset.set;
      document.querySelectorAll("[data-set]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
</script>
</body>
</html>
`;

writeFileSync(new URL("../public/design-system.html", import.meta.url), html);
console.log("Wrote public/design-system.html");
