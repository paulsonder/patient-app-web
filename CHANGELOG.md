# Changelog

All notable changes to this project are listed here. Versions follow
[Semantic Versioning](https://semver.org): while the version starts with 0, the app works and
can be tried, but screens, settings and data formats may still change between releases.
Version 1.0 will follow translation reviews by native speakers, a pilot with a real health
system, an accessibility check and a clinical safety note.

## [Unreleased]

- New app icon, replacing the heart, in the app and the browser tab. It uses the same theme colour as before, in light and dark mode
- Settings → About shows the app version. Preview and local builds also show the commit
- Contributing guide, code of conduct, security policy, and issue forms for bugs, features and translations

## [0.1.0] – 2026-12-19

First public preview.

### Patient app

- Read-only app for any FHIR R4 server with SMART on FHIR standalone patient launch
  (PKCE required). Ozone HIS (OpenMRS 3) is the first reference integration
- Screens: My care (appointments, prescriptions, referrals), Medical history (conditions,
  allergies, medicines, immunizations, lab results with trends, documents, imaging), Wallet
  and Inbox
- Family access: switch between your own record and those of people you care for
- Offline demo provider with a made-up family, plus the public SMART Health IT sandbox
- Lab results rounded for display, with number formats per language

### Sharing

- Share an International Patient Summary (IPS) by QR code. The summary is held in the
  code itself, so nothing is uploaded or stored online
- Share a vaccination history by QR code, choosing which vaccines to include. Marked as
  not an official certificate
- Wallet: patient summary and vaccination cards for each person, in a full-screen code view

### Languages and design

- 18 languages, including right-to-left Arabic, Persian and Urdu. The 17 non-English
  languages still need review by native speakers
- Light and dark themes that follow the device setting
- All colours in one design-tokens file (`src/theme/theme.json`), with a one-colour theme
  generator and automatic contrast checks (`npm run theme`, `npm run contrast`)

### Security and licensing

- Content Security Policy, HSTS and anti-framing headers; no refresh token by default;
  expired sessions go back to sign-in; document links open only if they're `https:`
- Licensed under the Mozilla Public License 2.0
- Terminology notices for SNOMED CT, LOINC, WHO ATC, CVX and UCUM, in the app and in
  `NOTICE`. The demo's SNOMED CT codes are all in SNOMED International's free Global
  Patient Set

[0.1.0]: https://github.com/paulsonder/patient-app-web/releases/tag/v0.1.0
