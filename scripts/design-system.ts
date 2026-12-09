/**
 * Generates public/design-system.html from the app's own tokens, so the page
 * can't drift from the code. Run: npm run design-system (also runs on build).
 */
import { writeFileSync } from "node:fs";
import { themes, typeScale, type ColourRoles, type ThemeName } from "../src/theme/tokens";
import { iconPaths } from "../src/theme/icons";

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
const label = (s: string) => s.replace(/([A-Z])/g, " $1").replace(/^./, (m) => m.toUpperCase());

const cssVars = (name: ThemeName) =>
  Object.entries(themes[name].colours).map(([k, v]) => `--${kebab(k)}:${v};`).join("");

// Material icons used across the app (filled set from @mui/icons-material).
const mui: Record<string, string> = {
  calendar: "M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 16H5V10h14zM9 14H7v-2h2zm4 0h-2v-2h2zm4 0h-2v-2h2zm-8 4H7v-2h2zm4 0h-2v-2h2zm4 0h-2v-2h2z",
  medication: "M6 3h12v2H6zm11 3H7c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2m-1 9h-2.5v2.5h-3V15H8v-3h2.5V9.5h3V12H16z",
  warning: "M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z",
  condition: "M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1m2 14H7v-2h7zm3-4H7v-2h10zm0-4H7V7h10z",
  lab: "M19.8 18.4 14 10.67V6.5l1.35-1.69c.26-.33.03-.81-.39-.81H9.04c-.42 0-.65.48-.39.81L10 6.5v4.17L4.2 18.4c-.49.66-.02 1.6.8 1.6h14c.82 0 1.29-.94.8-1.6",
  document: "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z",
  imaging: "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2M8.5 13.5l2.5 3.01L14.5 12l4.5 6H5z",
  person: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4m0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4",
  place: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5",
  info: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m1 15h-2v-6h2zm0-8h-2V7h2z",
  chevron: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  expand: "M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z",
  download: "M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z",
};
const svg = (d: string, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;

const roleGroups: [string, (keyof ColourRoles)[]][] = [
  ["Primary", ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "primaryButton"]],
  ["Secondary & tertiary", ["secondary", "secondaryContainer", "onSecondaryContainer", "tertiaryContainer", "onTertiaryContainer"]],
  ["Status", ["error", "errorContainer", "onErrorContainer", "successContainer", "onSuccessContainer"]],
  ["Surfaces", ["surface", "surfaceContainer", "surfaceContainerLow", "surfaceContainerHigh", "surfaceContainerHighest"]],
  ["Text & lines", ["onSurface", "onSurfaceVariant", "outline", "outlineVariant"]],
];
const inkFor = (k: keyof ColourRoles): keyof ColourRoles => {
  if (k.startsWith("on")) return k === "onPrimary" ? "primary" : "surface";
  const on = ("on" + k[0].toUpperCase() + k.slice(1)) as keyof ColourRoles;
  if (on in themes.nhs.colours) return on;
  if (k.startsWith("surface") || k.startsWith("outline")) return "onSurface";
  return "onPrimary";
};
const usage: Partial<Record<keyof ColourRoles, string>> = {
  primary: "Links, text buttons, focus",
  primaryButton: "Main call to action (NHS green)",
  secondaryContainer: "Next appointment card, avatars, active nav indicator",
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
      <figcaption><b>${label(k)}</b><code>--${kebab(k)}</code><span class="hex" data-nhs="${themes.nhs.colours[k]}" data-baseline="${themes.baseline.colours[k]}">${themes.nhs.colours[k]}</span>${usage[k] ? `<small>${usage[k]}</small>` : ""}</figcaption>
    </figure>`).join("")}
  </div>`).join("");

const typeRows = Object.entries(typeScale).map(([k, t]) => `
  <tr><td><code>${k}</code></td><td>${t.fontSize} / ${t.lineHeight} · ${t.fontWeight === 500 ? "Medium" : "Regular"}</td>
  <td style="font-size:${t.fontSize}px;line-height:${t.lineHeight};font-weight:${t.fontWeight}">Your next appointment is on Saturday</td></tr>`).join("");

const iconTiles = [
  ...Object.entries(iconPaths).map(([k, d]) => [k, d, "Figma (Material Symbols)"] as const),
  ...Object.entries(mui).map(([k, d]) => [k, d, "Material Icons"] as const),
].map(([k, d, src]) => `<figure class="icon">${svg(d)}<figcaption>${label(k)}<small>${src}</small></figcaption></figure>`).join("");

const row = (icon: string, tone: string, title: string, sub: string, trailing = "") => `
  <div class="row"><span class="bubble ${tone}">${svg(icon, 20)}</span><span class="row-text"><span class="t">${title}</span><span class="s">${sub}</span></span>${trailing}<span class="chev">${svg(mui.chevron)}</span></div>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design system · FHIR patient app</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{${cssVars("nhs")}}
:root[data-theme="baseline"]{${cssVars("baseline")}}
*{box-sizing:border-box}
body{margin:0;font-family:"Noto Sans",system-ui,sans-serif;background:var(--surface);color:var(--on-surface);font-size:14px;line-height:20px}
a{color:var(--primary)}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--on-surface-variant)}
header.top{position:sticky;top:0;z-index:5;background:var(--surface);border-bottom:1px solid var(--outline-variant)}
.wrap{max-width:1100px;margin:0 auto;padding:0 24px}
.top .wrap{display:flex;align-items:center;gap:16px;min-height:64px}
.top h1{font-size:22px;line-height:28px;font-weight:400;margin:0;flex:1}
.top nav a{margin-right:16px;text-decoration:none;font-weight:500}
.seg{display:inline-flex;border:1px solid var(--outline);border-radius:999px;overflow:hidden}
.seg button{font:inherit;font-weight:500;border:0;background:transparent;color:var(--on-surface);padding:8px 16px;cursor:pointer}
.seg button[aria-pressed="true"]{background:var(--secondary-container);color:var(--on-secondary-container)}
section{padding:40px 0 8px}
h2{font-size:28px;line-height:36px;font-weight:400;margin:0 0 8px}
h3{font-size:16px;line-height:24px;font-weight:500;margin:24px 0 12px}
p.lead{color:var(--on-surface-variant);max-width:720px;margin:0 0 16px}
.card{background:var(--surface-container-low);border-radius:16px;padding:16px}
.card > .title{display:flex;align-items:center;font-size:16px;line-height:24px;font-weight:500;margin-bottom:8px}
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
.s-warning{background:var(--tertiary-container);color:var(--on-tertiary-container)}
.s-neutral{background:var(--surface-container-high);color:var(--on-surface-variant)}
.filter{display:inline-flex;align-items:center;height:32px;padding:0 16px;border-radius:8px;font-size:14px;font-weight:500;letter-spacing:.1px;border:1px solid var(--outline);color:var(--on-surface);background:transparent}
.filter.on{background:var(--secondary);border-color:var(--secondary);color:var(--on-primary)}
.flex{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:999px;font:inherit;font-weight:500;border:0;cursor:pointer;text-decoration:none}
.btn svg{width:20px;height:20px}
.btn-primary{background:var(--primary-button);color:var(--on-primary)}
.btn-tonal{background:var(--secondary-container);color:var(--on-secondary-container)}
.btn-text{background:transparent;color:var(--primary)}
.appt{background:var(--secondary-container);color:var(--on-secondary-container);border-radius:16px;padding:20px}
.appt .h{display:flex;align-items:center;font-weight:500}.appt .h > span:first-child{flex:1}
.appt .when{font-size:24px;line-height:32px;margin:12px 0}
.appt .info{display:flex;gap:32px;flex-wrap:wrap;color:var(--on-surface-variant)}
.appt .info span{display:flex;gap:12px;align-items:center}.appt svg{width:20px;height:20px}
.navbar{display:flex;background:var(--surface-container);border-radius:16px;height:80px;align-items:center;justify-content:space-around;border:1px solid var(--outline-variant)}
.nav-item{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--on-surface-variant)}
.nav-item .ind{width:64px;height:32px;border-radius:16px;display:grid;place-items:center}
.nav-item.on{color:var(--on-surface)}.nav-item.on .ind{background:var(--secondary-container);color:var(--on-secondary-container)}
.pill{display:inline-flex;align-items:center;gap:8px;background:var(--surface-container-high);border-radius:28px;padding:4px 12px 4px 4px}
.avatar{width:40px;height:40px;border-radius:50%;background:var(--secondary-container);color:var(--on-secondary-container);display:grid;place-items:center;font-weight:500;font-size:16px}
.pill .n{font-weight:500;display:block}.pill .k{font-size:12px;color:var(--on-surface-variant)}
.note{display:flex;gap:12px;color:var(--on-surface-variant)}.note svg{width:20px;height:20px;flex-shrink:0}
.icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px}
.icon{margin:0;background:var(--surface-container-low);border-radius:12px;padding:16px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--on-surface-variant);text-align:center;font-size:12px}
.icon small{display:block;font-size:10px;opacity:.8}
.pagehead{display:flex;align-items:center;gap:16px}.pagehead .tt{flex:1}.pagehead h4{font-size:28px;line-height:36px;font-weight:400;margin:0}.pagehead p{margin:0;color:var(--on-surface-variant)}
.tokens td:first-child{width:200px;font-weight:500}.tokens td:nth-child(2){width:auto;font-size:14px;color:var(--on-surface)}
ul.rules{max-width:760px;padding-left:20px;margin:0}ul.rules li{margin-bottom:6px}
@media (max-width:760px){.top nav{display:none}.wrap{padding:0 16px}td:nth-child(2){width:auto}}
footer{padding:48px 0;color:var(--on-surface-variant);font-size:12px}
</style>
</head>
<body>
<header class="top"><div class="wrap">
  <h1>Design system</h1>
  <nav><a href="#colour">Colour</a><a href="#type">Type</a><a href="#shape">Shape</a><a href="#components">Components</a><a href="#icons">Icons</a></nav>
  <div class="seg" role="group" aria-label="Theme">
    <button type="button" data-set="nhs" aria-pressed="true">NHS</button><button type="button" data-set="baseline" aria-pressed="false">M3 baseline</button>
  </div>
</div></header>
<main class="wrap">
<section>
  <h2>FHIR patient app</h2>
  <p class="lead">Material 3, themed with NHS colours and set in Noto Sans. This page is generated from <code>src/theme/tokens.ts</code> and <code>src/theme/icons.ts</code>, the same files the app uses, and mirrors the “Theme” variables in Figma (file “App”). Use the switch above to preview the M3 baseline mode.</p>
  <p class="lead"><a href="/">Open the app</a> · <a href="https://github.com/paulsonder/patient-app-web">Source on GitHub</a></p>
</section>

<section id="colour">
  <h2>Colour</h2>
  <p class="lead">Components only use colour roles, never raw hex. Add a brand by adding a mode with the same roles. Each role is paired with its “on” colour for text and icons on top of it.</p>
  ${swatches}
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
    <tr><td>Status chips</td><td>24px tall · 8px corners · Label medium</td></tr>
    <tr><td>Filter chips</td><td>32px tall · 8px corners · Label large · 16px side padding</td></tr>
    <tr><td>Buttons</td><td>Fully rounded · 40px min height (48px in the appointment card) · 16px side padding</td></tr>
    <tr><td>List rows</td><td>12px vertical padding · 16px side padding · 40px icon bubble · 16px gap</td></tr>
    <tr><td>Dividers</td><td>M3 inset: 1px Outline variant, starting at the row text (72px with an icon, 16px without)</td></tr>
    <tr><td>Page header</td><td>32px above (24px phone) · title + subtitle · person switcher on the right · 24px to first card</td></tr>
    <tr><td>Grid</td><td>Content max 1100px, centred · 16px gaps between cards · 8px spacing unit</td></tr>
    <tr><td>Navigation</td><td>Phone: bottom bar, 80px · Desktop (≥900px): 96px navigation rail</td></tr>
  </table>
</section>

<section id="components">
  <h2>Components</h2>
  <div class="grid">
    <div>
      <h3>Page header</h3>
      <div class="pagehead"><div class="tt"><h4>My care</h4><p>John Doe · from Demo District Hospital</p></div>
      <span class="pill"><span class="avatar">JD</span><span><span class="n">John Doe</span><span class="k">Switch person</span></span>${svg(mui.expand)}</span></div>
      <p class="spec">Every page. Back arrow sits before the title on subpages.</p>
    </div>
    <div>
      <h3>Next appointment</h3>
      <div class="appt"><div class="h"><span>Next appointment</span><span class="status s-info">In 3 days</span></div>
      <div class="when">Sat, Dec 12 · 10:00–10:30</div>
      <div class="info"><span>${svg(mui.person)}Dr. John Cooper Clarke · General medicine</span><span>${svg(mui.place)}Acme District Hospital</span></div>
      <div class="flex" style="margin-top:12px"><a class="btn" style="color:var(--on-secondary-container)">${svg(mui.place)}Directions</a><a class="btn btn-text">${svg(mui.calendar)}Add to calendar</a></div></div>
    </div>
    <div>
      <h3>Card with list</h3>
      <div class="card"><div class="title"><span>Important to know</span></div>
        ${row(mui.warning, "alert", "Penicillin allergy", "Anaphylaxis", '<span class="status s-error">High risk</span>')}
        ${row(mui.condition, "", "Type 2 diabetes", "Since March 2024", '<span class="status s-info">Active</span>')}
        ${row(mui.medication, "", "Metformin 500 mg", "1 tablet twice a day with food")}
      </div>
      <p class="spec">Section titles sit above cards (Title medium, 16px below). Rows show a hover state and inset dividers.</p>
    </div>
    <div>
      <h3>Navigation list</h3>
      <div class="card">
        ${row(mui.calendar, "accent", "Appointments", "2 upcoming · 1 past")}
        ${row(mui.medication, "accent", "Prescriptions", "2 active · 1 past")}
        ${row(iconPaths.referral, "accent", "Referrals", "1 open · 1 closed")}
      </div>
      <p class="spec">Used for “All records” and “Access health services”. Accent icon bubbles.</p>
    </div>
    <div>
      <h3>Chips</h3>
      <div class="flex"><span class="status s-error">High risk</span><span class="status s-success">Normal</span><span class="status s-info">Active</span><span class="status s-warning">Unconfirmed</span><span class="status s-neutral">Completed</span></div>
      <p class="spec">Status chips: small, not interactive.</p>
      <div class="flex" style="margin-top:16px"><span class="filter on">All</span><span class="filter">Out of range</span></div>
      <p class="spec">Filter chips: 32px, the only large chips.</p>
    </div>
    <div>
      <h3>Buttons</h3>
      <div class="flex"><button class="btn btn-primary">Continue</button><button class="btn btn-tonal">${svg(mui.download)}Download summary (PDF)</button><button class="btn btn-text">All prescriptions</button></div>
      <p class="spec">Filled green for the main action (sign in), tonal for secondary actions, text for links in card headers.</p>
    </div>
    <div>
      <h3>Navigation bar</h3>
      <div class="navbar">
        <span class="nav-item on"><span class="ind">${svg(iconPaths.myCare)}</span>My care</span>
        <span class="nav-item"><span class="ind">${svg(iconPaths.medicalHistory)}</span>Medical history</span>
        <span class="nav-item"><span class="ind">${svg(iconPaths.inbox)}</span>Inbox</span>
      </div>
      <p class="spec">Three destinations. Same items and icons on the desktop rail.</p>
    </div>
    <div>
      <h3>Note</h3>
      <div class="note">${svg(mui.info)}<span>Recorded by Demo District Hospital. If something is missing or wrong, tell your care team.</span></div>
      <p class="spec">Provenance and read-only hints, Body medium, On surface variant.</p>
    </div>
  </div>
</section>

<section id="icons">
  <h2>Icons</h2>
  <p class="lead">24px, filled. Navigation and referral icons come from the Figma file (Material Symbols); others are Material Icons. Icons inherit their colour from the role around them.</p>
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
document.querySelectorAll(".seg button").forEach(b=>b.addEventListener("click",()=>{
  const t=b.dataset.set;document.documentElement.dataset.theme=t;
  document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  document.querySelectorAll(".hex").forEach(h=>h.textContent=h.dataset[t]);
}));
</script>
</body>
</html>
`;

writeFileSync(new URL("../public/design-system.html", import.meta.url), html);
console.log("Wrote public/design-system.html");
