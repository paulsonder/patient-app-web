# FHIR Patient App

An open-source, **read-only** patient app for any FHIR R4 server that supports
[SMART on FHIR](https://hl7.org/fhir/smart-app-launch/) standalone patient launch.
Patients sign in with their healthcare provider and see their appointments, results
and records. The app knows nothing about the system behind the server; Ozone HIS
(OpenMRS 3) is the first reference integration.

- Web first (responsive, phone and desktop), Android later
- Browser-only: a static build with no backend, so it can be hosted anywhere
- Material 3 colour roles and type scale, Noto Sans type
- Includes an offline **demo provider** with a synthetic patient

## Quick start

Needs Node 20.19 or later, or Node 22.12 or later.

```bash
npm install
cp .env.example .env.local   # optional
npm run dev                  # http://localhost:5173
```

Choose **Demo District Hospital** to explore with synthetic data, or
**SMART Health IT sandbox** to try a real SMART sign-in with test patients.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm test` | Run unit tests |
| `npm run preview` | Serve the production build locally |

## Configuration

Everything a deployer changes is an environment variable (see `.env.example`).
Values are compiled into the browser bundle, so **never put secrets here**.

| Variable | Purpose | Default |
| --- | --- | --- |
| `VITE_APP_NAME` | Name on the sign-in screen | `Your health record` |
| `VITE_ENABLE_DEMO` | Show the synthetic demo provider | `true` |
| `VITE_SANDBOX_ISS` | SMART sandbox FHIR base URL | SMART Health IT R4, patient standalone launch |
| `VITE_PROVIDER_NAME` / `_DESCRIPTION` | Your provider's display name | – |
| `VITE_PROVIDER_ISS` | Your provider's FHIR base URL | – |
| `VITE_PROVIDER_CLIENT_ID` | Client ID registered with your identity server | `fhir-patient-app` |
| `VITE_PROVIDER_SCOPE` | SMART scopes | `openid fhirUser launch/patient patient/*.read` |
| `VITE_CSP_CONNECT` | Extra https hosts the app may call, space-separated, e.g. a sign-in server on a different host from the FHIR server | – |

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel, **Add New → Project**, import the repo. Vercel detects Vite;
   `vercel.json` already sets the build, the single-page-app rewrite (so the
   SMART redirect to `/callback` works) and security headers.
3. Add environment variables under **Settings → Environment Variables** if you
   want to change the defaults.
4. Deploy. Every pull request gets its own preview URL.

**Redirect URIs:** your identity server must allow `https://<your-domain>/callback`.
Preview URLs change per deploy, so register a fixed domain (or a wildcard if your
identity server supports it). The SMART Health IT sandbox accepts any redirect URI.

## Connecting a FHIR server

The server needs:

- FHIR R4 with SMART App Launch (standalone patient launch, public client). PKCE with S256 is required: the app won't sign in to a server that doesn't support it
- If the token endpoint is on a different host from the FHIR server, add that host to `VITE_CSP_CONNECT`
- Patient-scoped read access, e.g. `patient/*.read`
- CORS allowing your app's domain
- Search by `patient` on the resources below

| Screen | Resources |
| --- | --- |
| Home, History | Patient, AllergyIntolerance, Condition, MedicationStatement, Immunization |
| Lab results | Observation (`category=laboratory`) |
| Imaging | DiagnosticReport (radiology categories) |
| Documents | DocumentReference |
| My care | Appointment, MedicationRequest, ServiceRequest |

The app reads the server's CapabilityStatement and shows a
"not available from your provider" message for any resource the server doesn't support.

### Ozone HIS (OpenMRS 3) notes

- FHIR base URL: `https://<ozone-host>/openmrs/ws/fhir2/R4`
- Use Keycloak with the OpenMRS SMART-on-FHIR plugins to issue patient-scoped tokens
- If the server doesn't send CORS headers for your domain, add a proxy rewrite in `vercel.json`
- Record any FHIR gaps found (e.g. Appointment, ServiceRequest) in this README rather than working around them in code

## FHIR demo data

The demo provider's synthetic family (John Doe, and his children Lily, 2, and
Grace, 9) is standard FHIR R4 data with standard codes:

| Concept | Code system |
| --- | --- |
| Conditions, allergy substances | SNOMED CT |
| Medicines | WHO ATC |
| Vaccines | CVX |
| Lab tests, document and imaging types | LOINC |
| Units | UCUM |

`fhir/demo/` holds one FHIR **transaction Bundle** per person, ready to load into any
FHIR R4 server (for example an Ozone/OpenMRS test instance or HAPI FHIR):

```bash
curl -X POST -H "Content-Type: application/fhir+json" \
  --data @fhir/demo/demo-john-doe.json https://your-server/fhir
```

Dates are relative to the day of export, so refresh the files with `npm run export:fhir`.

Validation:

- `npm run validate:fhir` checks the Bundles against the FHIR R4 (4.0.1) data model,
  references, required codes, standard terminologies and UCUM units
  (`pip install -r scripts/requirements-fhir.txt` first).
- GitHub Actions (`.github/workflows/fhir.yml`) also runs the official HL7 FHIR
  validator, including terminology checks, whenever the demo data changes.

## Project structure

```
src/
  config.ts           providers and deployment settings (from env vars)
  fhir/source.ts      DataSource interface; demo and SMART implementations
  fhir/mappers.ts     FHIR resources → view models (tolerant of missing fields)
  fhir/demoData.ts    synthetic demo patient (John Doe)
  fhir/demoFamily.ts  demo family: John plus two children
  fhir/demoCodes.ts   SNOMED CT / ATC / CVX / LOINC / UCUM codes for the demo data
scripts/              FHIR Bundle export and validation
fhir/demo/            exported FHIR transaction Bundles
  theme/theme.json    all colours (W3C Design Tokens): light, dark and avatar colours
  theme/contrast-rules.json  accessibility rules every theme must pass
  theme/tokens.ts     reads theme.json; type scale
  components/         app shell, shared UI, trend chart; AppLogo.tsx is the logo mark
  screens/            one file per area
brand/app-icon.svg    the logo mark (source); public/favicon.svg is the browser icon
```

## Design

Designs live in Figma (file "App"; the current screens are on the page "Version 3 – As built").
Colour roles in `src/theme/theme.json` mirror the Figma "Theme" variable collection; keep the two in sync.

**Design system page:** [`public/design-system.html`](public/design-system.html), live at
[/design-system.html](https://patient-app-web.vercel.app/design-system.html). It covers colour roles,
the type scale, shape and spacing, components and icons. It is generated from
`src/theme/theme.json`, `src/theme/tokens.ts` and `src/theme/symbols.ts` by `npm run design-system`, which also runs on every
build, so it can't drift from the app. Don't edit the HTML by hand.

**Themes:** light and dark, following the device setting by default. People choose Light, Dark or
"Use device setting" in **Settings → Theme**.

### Changing the colours

All colours are in one file, [`src/theme/theme.json`](src/theme/theme.json), in the
[W3C Design Tokens](https://www.designtokens.org/) format: the Material 3 colour roles for the light
and dark themes (`color.light`, `color.dark`), and the avatar colours (`color.avatar`). Components
only use these roles, never raw colours, and `index.html` takes its two colours from the same file
when the app is built. To change the colours:

1. **From one brand colour:** `npm run theme -- "#7b1fa2"` builds a full light and dark theme with
   Google's [Material Color Utilities](https://github.com/material-foundation/material-color-utilities)
   (the standard Material 3 "tonal spot" scheme), checks it, and writes `theme.json` only if every
   check passes. If one fails it tries Material's medium and then high contrast levels. Add
   `--out file.json` to try a colour without replacing the current theme. Avatar colours are kept.
2. **By hand:** edit any value in `theme.json`, for example to match a brand's exact colour.
3. **Check:** `npm run contrast` lists every check with its ratio and exits with an error if one fails.
   The test suite runs the same checks, so a build with an inaccessible theme fails.

The rules are data, in [`src/theme/contrast-rules.json`](src/theme/contrast-rules.json): text on its
background needs 4.5:1 (WCAG AA), outlines and the main button need 3:1 against the page, and avatar
initials need 7:1, with every avatar colour different from the others and from the container
colours. `src/theme/check.ts` applies them; a theme-editing tool can use the same two files so it
checks exactly what the app does.

After changing colours, update the Figma "Theme" variables to match.

## Sharing a patient summary

Under **Share or download your summary**, *Share summary with provider* opens the code view (see Wallet) with a QR code. A healthcare provider scans it and sees the patient's summary in their browser at `/ips`, laid out by the HL7 International Patient Summary (IPS) sections: allergies and intolerances, problem list, medication summary, immunizations and recent results. They can print it or download it as a FHIR IPS document Bundle (`Composition` type LOINC 60591-5).

The summary travels inside the link, after the `#` (compressed JSON, see `src/ips/summary.ts`). Browsers never send that part to a server, so nothing is uploaded or stored, and the `/ips` page needs no sign-in. The trade-offs: anyone who scans the code can read it, it can't be revoked or expire, and it has to stay small enough to scan (older results are dropped if needed). A production deployment would more likely use [SMART Health Links](https://docs.smarthealthit.org/smart-health-links/), with an encrypted payload hosted by the provider.

## Sharing a vaccination history

On **Immunizations**, *Share vaccination history* opens a QR code with the person's completed
vaccinations, for a clinic, travel clinic or health worker (after moving country, for catch-up
vaccination, or at a migrant health check). People choose which vaccines to include: all are
ticked to start with, and the code updates as they untick any. A vaccine history can reveal
sensitive things, such as hepatitis B or rabies treatment.

The code opens `/vaccinations`, which works like `/ips`: no sign-in, data only in the link
(`src/ips/vaccinations.ts`, same compression), print, and download as a FHIR `collection` Bundle
(Patient plus Immunization resources, `primarySource: false`). Only name and birth date are shared
about the person. Each dose carries vaccine, date, dose number, lot, manufacturer, place and the
vaccine code.

**It is not a vaccination certificate, and the app says so** in the sheet and as the first thing
on the shared page. Proof of vaccination for travel is the WHO International Certificate of
Vaccination or Prophylaxis (ICVP). Its digital form must be signed by an issuer the country has
authorised through WHO's Global Digital Health Certification Network (GDHCN), with one signed QR
code per dose. A patient-side app can't sign records. If a provider or registry starts issuing
signed credentials (digital ICVP or SMART Health Cards), the next step is for the app to fetch and
show those signed codes unchanged, like a wallet, rather than generating its own. Never style the
shared page like the yellow card or use WHO marks.

## Wallet

A fourth tab, between Medical history and Inbox, with share codes for everyone this sign-in can
see (the same list as the person switcher), two cards each: **Patient summary** and **Vaccination
history**. On phones the cards are tiles, two per row; on desktop each person gets a column of full
cards. Designs: Figma page "Wallet concept (Dec 2026)".

- **Code view** (`CodeViewer` in `src/components/ShareSummary.tsx`). Tapping a card opens its code full
  screen on phones, in the card's colour, with the person's name and birth date, "Copy from
  {provider} · as of {time}", and a hint to turn up the brightness. Swipe or use the dots to move
  between the person's cards. Desktop uses a dialog, with the arrow keys moving between cards. The
  screen is kept on while a code is showing (Screen Wake Lock API, where supported). The share
  buttons on My care, Medical history and Immunizations open the same view.
- **Copies, not certificates.** Each card says where it came from, and the tab says the cards aren't
  official certificates. Credentials signed by an authorised issuer (digital ICVP, SMART Health
  Cards) would appear as separate "Verified" cards; the app never makes its own.
- **Dependents on real servers.** People appear only if the server's `listPatients()` returns them.
  With a SMART sign-in that's usually just the signed-in person; parent and carer access depends on
  the server and its identity provider.
- **Offline** isn't built yet. Keeping codes on the device stores health data there, so it needs its
  own policy (expiry, clearing on sign-out) first.

## Languages

The interface is available in 18 languages: English, German, Spanish, French, Indonesian, Swahili, Portuguese (Brazil), Vietnamese, Turkish, Russian, Hindi, Bengali, Simplified Chinese, Japanese, Korean, Arabic, Persian and Urdu. People pick a language in **Settings → Language** or on the sign-in page; the app starts in the browser’s language when it is one of these, and remembers the choice on the device.

Only the interface is translated. Everything from the health record (names, conditions, medicines, instructions, places) is shown exactly as the provider recorded it. Dates are formatted for the chosen language.

**Right-to-left (Arabic, Persian, Urdu):** the page switches to `dir="rtl"` and an Emotion style cache with `stylis-plugin-rtl` mirrors margins, padding and positions, so components need no RTL code. Icons that point along the reading direction (back, chevrons, open in new, sign out) are mirrored. Record data in a left-to-right script keeps its own order through `bidi()` in `src/components/ui.tsx`. Charts and the result range bar stay left-to-right, like the numbers in them. Arabic and Persian use Western digits, and Persian the Gregorian calendar, so dates match the record's values; Noto Sans Arabic covers all three languages.

**Scripts and fonts:** Bengali also uses Western digits and loads Noto Sans Bengali. Chinese, Japanese and Korean use the device's fonts, with the current language's fonts first in the stack so shared characters take the right regional shapes. Korean wraps between words (`word-break: keep-all`). German keeps capitals when a label is used mid-sentence (`midSentence()`); other languages lower-case it with their own rules.

Strings live in `src/i18n/strings.ts` (the newer languages in `src/i18n/locales/`), keyed by the English text. Use `t("English text", { placeholder })` in components and mappers; a key missing from a language falls back to English. For counts, use `tn(n, "{n} result", "{n} results")`; languages with extra plural forms add them as `"{n} results|few"` (see Russian).

## Numbers in results

Lab systems send values with whatever precision they store, and test servers often send far
more than a lab could measure (the SMART sandbox sends values like `78.24450178609376 mg/dL`).
The app rounds values **for display only**, in `src/fhir/numbers.ts`:

1. **Never more decimals than the lab sent.** `5.4` stays `5.4`. (JSON can't keep trailing zeros,
   so a lab's `5.0` arrives as `5` and is shown as `5`.)
2. **With a reference range, as many decimals as the range's limits use**, but at least 2
   significant figures. Against `70–99 mg/dL`, `78.2445…` shows as `78`; against `0–1`, `0.45`
   stays `0.45`. **Without a range, 3 significant figures**: `78.2`, `0.0346`, `1235`.
3. **Never round across a range limit.** If rounding would move a value onto the other side of a
   limit, more decimals are kept: `99.4` against `70–99` shows as `99.4` (flagged High), not `99`.

What is **not** rounded:

- High/Low flags are worked out from the exact value (or taken from the lab's own interpretation).
- Trend charts plot exact values; only the numbers written on the chart are rounded.
- Reference range limits keep the lab's precision. A range the lab sends as text is shown as written.
- The shared summary link and the FHIR IPS download carry the exact values; the `/ips` page applies
  the same display rules.

### Number formats by language

Values use the selected language's decimal mark through `Intl.NumberFormat`, always with
Western (0–9) digits and no thousands separators. Lab values rarely need separators, and "4.500"
or "4,500" is easy to misread as a decimal by someone used to the other convention.

| Language | Intl locale | Decimal mark | Digits | 1234.5 shows as |
| --- | --- | --- | --- | --- |
| English | `en` | point | 0–9 | 1234.5 |
| Deutsch | `de-DE` | comma | 0–9 | 1234,5 |
| Español | `es` | comma | 0–9 | 1234,5 |
| Français | `fr` | comma | 0–9 | 1234,5 |
| Bahasa Indonesia | `id-ID` | comma | 0–9 | 1234,5 |
| Kiswahili | `sw` | point | 0–9 | 1234.5 |
| Português | `pt-BR` | comma | 0–9 | 1234,5 |
| Tiếng Việt | `vi-VN` | comma | 0–9 | 1234,5 |
| Türkçe | `tr-TR` | comma | 0–9 | 1234,5 |
| Русский | `ru-RU` | comma | 0–9 | 1234,5 |
| हिन्दी | `hi-IN` | point | 0–9 | 1234.5 |
| বাংলা | `bn-BD-u-nu-latn` | point | 0–9 (Bengali digits switched off) | 1234.5 |
| 中文（简体） | `zh-CN` | point | 0–9 | 1234.5 |
| 日本語 | `ja-JP` | point | 0–9 | 1234.5 |
| 한국어 | `ko-KR` | point | 0–9 | 1234.5 |
| العربية | `ar-u-nu-latn` | point | 0–9 (Arabic-Indic digits switched off) | 1234.5 |
| فارسی | `fa-IR-u-ca-gregory-nu-latn` | point | 0–9 (Persian digits switched off) | 1234.5 |
| اردو | `ur-PK` | point | 0–9 | 1234.5 |

Arabic, Persian and Bengali would use their own digits by default. The app switches them to
Western digits so values match printed lab reports and the numbers in the record, and so a page
never mixes two digit systems. In right-to-left languages, values are wrapped as left-to-right
text so the number and its unit stay in order. The table is checked by `src/fhir/numbers.test.ts`:
update both if you add a language or change a locale.

## Privacy and safety

- Read-only: the app never writes to the provider's system
- Session data stays in the browser tab (`sessionStorage`) and is cleared on sign-out
- No refresh token by default (the scope leaves out `offline_access`). When the access token expires, or the server answers 401, the app goes back to sign-in. Add `offline_access` to the scope only if you accept a long-lived token in browser storage
- No analytics or third-party calls by default
- Use synthetic data only on public demos
- Results show the lab's typical range but no clinical interpretation

### Security measures

- **Content Security Policy.** The build adds a policy to `index.html`: the app runs only its own scripts, and may only call its own origin, the configured FHIR servers and any hosts in `VITE_CSP_CONNECT`. `vercel.json` adds `frame-ancestors 'none'`, HSTS and other headers
- **Sign-in.** SMART standalone launch with PKCE required; servers come only from configuration, never from a link
- **Server data is shown as text**, never as HTML. Document links open only if they're `https:` addresses
- **Shared links** are refused if they're over 20,000 characters or expand to more than 1 MB, so a crafted link can't freeze the viewer's browser
- **Calendar files** escape appointment text as iCalendar requires
- **Dependencies.** `npm audit --omit=dev` reports what ships to users; run it before each release

## Terminology licences

The app shows medical codes from five code systems, and the demo data contains a few dozen of
them. None is "open source" in the software sense; each has its own terms. The notices are in
[`NOTICE`](NOTICE) and in the app under **Settings → About → Terminology notices**
(`src/terminologyNotices.ts`).

| Code system | Used for | Terms |
| --- | --- | --- |
| LOINC | Lab tests, document and imaging types | Free worldwide; include the LOINC notice |
| SNOMED CT | Conditions, allergy substances | Showing codes and their names is free everywhere under the Global Patient Set (GPS). Hierarchies and reasoning need a SNOMED CT licence, which the app doesn't use |
| WHO ATC | Medicine classes | Free to use as reference codes with attribution; no commercial copying or changes to the index |
| CVX | Vaccines | Public domain (US CDC) |
| UCUM | Units | Free under the UCUM licence; include the UCUM notice |

**SNOMED CT and the Global Patient Set.** SNOMED International's [Global Patient Set](https://gps.snomed.org)
(GPS) is a free set, under a Creative Commons licence, of every active concept in the SNOMED CT
International Edition: its code, fully specified name and preferred term. It replaces the older,
smaller IPS Terminology. With the GPS, anyone in any country may receive, store, exchange and display
SNOMED CT codes and their names. Anything that uses SNOMED CT's hierarchies (parent and child concepts,
subsumption, value sets built from them) needs a full SNOMED CT licence. This app does none of that.

- **Demo data:** all 12 SNOMED CT codes in `src/fhir/demoCodes.ts` (6 conditions, 6 allergy substances)
  were checked on 19 December 2026 and are active concepts in the International Edition's core module,
  so they're all in the GPS. The demo needs no SNOMED CT licence anywhere.
- **Deployments:** the app only displays the codes the provider's server sends, which the GPS covers.
  The provider's own systems may still need a SNOMED CT licence for what they do with the full
  terminology; that's the provider's or country's responsibility. Codes from a national extension
  (not the International Edition) aren't in the GPS. Before deploying in a country, check with its
  national release centre or SNOMED International.

## Versions and releases

The version lives in one place: `version` in `package.json`. The app shows it under
**Settings → About → Version**. Production builds show just the number (`0.1.0`); preview and local
builds add the commit (`0.1.0 · 8db441e`), so you can tell which build you're testing.

To release:

1. Move the **Unreleased** notes in [`CHANGELOG.md`](CHANGELOG.md) under a new version heading.
2. Bump the version with `npm version minor --no-git-tag-version` (or `patch` for fixes only), in the same pull request.
3. After merging, publish a GitHub release with a `v` tag, such as `v0.2.0`, using the changelog notes.

## Contributing

Bug reports, translation reviews, testing with real FHIR servers and code are all welcome.
[CONTRIBUTING.md](CONTRIBUTING.md) explains how to help, and everyone taking part follows the
[Code of Conduct](CODE_OF_CONDUCT.md). Please report security problems privately, as described in
[SECURITY.md](SECURITY.md), not in a public issue.

## Licence

[Mozilla Public License 2.0](LICENSE) (MPL 2.0). You can use the app in open or closed products; changes to its own files must be shared under the same licence.
