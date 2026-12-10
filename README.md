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
| `VITE_PROVIDER_SCOPE` | SMART scopes | `openid fhirUser launch/patient patient/*.read offline_access` |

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

- FHIR R4 with SMART App Launch (standalone patient launch, public client with PKCE)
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
| Payments | Invoice (not yet implemented) |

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
  theme/tokens.ts     colour roles exported from the Figma "Theme" variables
  components/         app shell, shared UI, trend chart
  screens/            one file per area
```

## Design

Designs live in Figma (file "App"; the current screens are on the page "Version 3 – As built").
Colour roles in `src/theme/tokens.ts` mirror the Figma "Theme" variable collection; keep the two in sync.

**Design system page:** [`public/design-system.html`](public/design-system.html), live at
[/design-system.html](https://patient-app-web.vercel.app/design-system.html). It covers colour roles,
the type scale, shape and spacing, components and icons. It is generated from
`src/theme/tokens.ts` and `src/theme/symbols.ts` by `npm run design-system`, which also runs on every
build, so it can't drift from the app. Don't edit the HTML by hand.

**Themes:** light and dark, following the device setting by default, defined as two sets of the same colour roles in
`src/theme/tokens.ts`. People choose Light, Dark or "Use device setting" in **Settings → Theme**.
Every text/background pairing must meet WCAG AA (4.5:1) in both themes; the test suite checks this
(`src/theme/contrast.test.ts`), and `npm run contrast` prints the ratios.

## Sharing a patient summary

Under **Share or download your summary**, *Share summary with provider* opens a sheet with a QR code. A healthcare provider scans it and sees the patient's summary in their browser at `/ips`, laid out by the HL7 International Patient Summary (IPS) sections: allergies and intolerances, problem list, medication summary, immunizations and recent results. They can print it or download it as a FHIR IPS document Bundle (`Composition` type LOINC 60591-5).

The summary travels inside the link, after the `#` (compressed JSON, see `src/ips/summary.ts`). Browsers never send that part to a server, so nothing is uploaded or stored, and the `/ips` page needs no sign-in. The trade-offs: anyone who scans the code can read it, it can't be revoked or expire, and it has to stay small enough to scan (older results are dropped if needed). A production deployment would more likely use [SMART Health Links](https://docs.smarthealthit.org/smart-health-links/), with an encrypted payload hosted by the provider.

## Languages

The interface is available in 18 languages: English, German, Spanish, French, Indonesian, Swahili, Portuguese (Brazil), Vietnamese, Turkish, Russian, Hindi, Bengali, Simplified Chinese, Japanese, Korean, Arabic, Persian and Urdu. People pick a language in **Settings → Language** or on the sign-in page; the app starts in the browser’s language when it is one of these, and remembers the choice on the device.

Only the interface is translated. Everything from the health record (names, conditions, medicines, instructions, places) is shown exactly as the provider recorded it. Dates are formatted for the chosen language.

**Right-to-left (Arabic, Persian, Urdu):** the page switches to `dir="rtl"` and an Emotion style cache with `stylis-plugin-rtl` mirrors margins, padding and positions, so components need no RTL code. Icons that point along the reading direction (back, chevrons, open in new, sign out) are mirrored. Record data in a left-to-right script keeps its own order through `bidi()` in `src/components/ui.tsx`. Charts and the result range bar stay left-to-right, like the numbers in them. Arabic and Persian use Western digits, and Persian the Gregorian calendar, so dates match the record's values; Noto Sans Arabic covers all three languages.

**Scripts and fonts:** Bengali also uses Western digits and loads Noto Sans Bengali. Chinese, Japanese and Korean use the device's fonts, with the current language's fonts first in the stack so shared characters take the right regional shapes. Korean wraps between words (`word-break: keep-all`). German keeps capitals when a label is used mid-sentence (`midSentence()`); other languages lower-case it with their own rules.

Strings live in `src/i18n/strings.ts` (the newer languages in `src/i18n/locales/`), keyed by the English text. Use `t("English text", { placeholder })` in components and mappers; a key missing from a language falls back to English. For counts, use `tn(n, "{n} result", "{n} results")`; languages with extra plural forms add them as `"{n} results|few"` (see Russian).

## Privacy and safety

- Read-only: the app never writes to the provider's system
- Session data stays in the browser tab (`sessionStorage`) and is cleared on sign-out
- No analytics or third-party calls by default
- Use synthetic data only on public demos
- Results show the lab's typical range but no clinical interpretation

## Licence

[Mozilla Public License 2.0](LICENSE) (MPL 2.0). You can use the app in open or closed products; changes to its own files must be shared under the same licence.
