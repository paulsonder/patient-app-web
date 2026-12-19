# Contributing

Thank you for helping. This is an open-source, read-only patient app for FHIR R4 servers, built for
health systems around the world. Contributions of every kind are welcome: bug reports, translations,
testing with real FHIR servers, design and code.

By taking part, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Never share patient data

Don't put real patient information anywhere in this project: not in issues, pull requests,
screenshots, logs, test files or FHIR examples. Use the demo provider or the SMART Health IT sandbox,
which only hold made-up people. If a bug only shows up with real data, describe its shape (which
resource, which fields are missing or unusual) instead of the data itself.

Found a security problem? Don't open an issue. Follow [SECURITY.md](SECURITY.md) instead.

## Ways to help

- **Report a bug or suggest a feature.** Use the [issue forms](https://github.com/paulsonder/patient-app-web/issues/new/choose). Check
  existing issues first.
- **Review or improve a translation.** The 17 non-English languages haven't yet been reviewed by
  native speakers, and health wording matters. Open a translation issue, or edit the language file
  directly (see [Translations](#translations)).
- **Test with your FHIR server.** Tell us what works and what doesn't with your system (OpenMRS,
  HAPI, a national platform or other). See "Connecting a FHIR server" in the [README](README.md).
- **Write code or documentation.** For anything bigger than a small fix, open an issue first so we
  can agree on the approach before you spend time on it.

## Setting up

You need Node 20.19 or later, or Node 22.12 or later.

```bash
npm install
npm run dev
```

Open the address it prints and choose **Demo District Hospital** to sign in with made-up data.
The [README](README.md) explains configuration, the project structure and the design system.

## Making a change

1. Fork the repository and create a branch from `main`, named for the change, such as
   `fix/result-rounding` or `feature/offline-mode`.
2. Make the change. Keep each pull request to one topic.
3. Run the same checks as GitHub does:

   ```bash
   npm run typecheck
   npm test
   npm run contrast
   npm run build
   ```

4. Add a line under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for anything people will notice.
5. Open a pull request and fill in the template. Vercel builds a preview of each pull request, so
   reviewers can try your change.

A maintainer will review it. Merged changes go live straight away and are included in the next
release.

### Guidelines

- **Keep it read-only.** The app shows records; it never writes to the FHIR server. It also gives no
  clinical advice or interpretation.
- **Stick to FHIR R4 and open standards.** Avoid code that only works with one vendor's server.
- **Every visible string goes through `t()`.** See [Translations](#translations).
- **Use the theme.** Colours come from `src/theme/theme.json`; don't hard-code colours in components.
  `npm run contrast` checks every colour pair.
- **Accessibility.** Use real buttons and links, label icon-only controls, and check your change with
  a keyboard and at large text sizes.
- **Add tests** for logic (mapping FHIR data, number formatting, sharing). Tests live next to the
  code as `*.test.ts`.
- **No new dependencies** without a reason in the pull request. Anything that ships to users must
  pass `npm audit`.

## Translations

Strings are keyed by their English text:

- English, French, Spanish, Portuguese, Chinese, Hindi, Russian, Arabic, Urdu and Vietnamese are in
  `src/i18n/strings.ts`
- The other languages are in `src/i18n/locales/<code>.ts`

To fix a translation, edit its value and open a pull request. Say whether you're a native speaker,
and whether you work in health care. Both help reviewers.

To add a language, open a translation issue first. The README's "Languages" section explains how
plurals, right-to-left scripts and fonts are handled.

The terminology notices (Settings → About → Terminology notices) stay in English, because they're
the code-system owners' legal wording.

## Licence

This project is licensed under the [Mozilla Public License 2.0](LICENSE). By contributing, you agree
that your contribution is licensed under the same terms.
