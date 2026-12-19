# Security policy

This app shows people their health records, so we take security problems seriously. Thank you for
reporting them responsibly.

## Reporting a vulnerability

**Please don't report security problems in public issues, pull requests or discussions.**

Report them privately through GitHub:

1. Go to the repository's **Security** tab.
2. Choose **Report a vulnerability**.
3. Describe the problem, how to reproduce it, and what an attacker could do with it.

If you can't use GitHub, email **paul@sonderdesign.org** with "Security" in the subject.

Please don't include real patient data. Use the demo provider or the SMART Health IT sandbox to show
the problem.

## What to expect

- We'll confirm we've received your report within 5 working days.
- We'll keep you updated while we investigate and fix it.
- Once a fix is released, we'll publish a security advisory and credit you, unless you'd rather
  stay anonymous.

Please give us reasonable time to fix the problem before you share it publicly.

## Supported versions

The project is in its 0.x preview stage. Only the latest release and `main` receive security fixes.

| Version | Supported |
| --- | --- |
| Latest 0.x release | Yes |
| Older releases | No |

## Scope

In scope: the app's code in this repository, including sign-in, sharing links, QR codes, the
Content Security Policy and the build.

Out of scope: problems in a FHIR server, sign-in server or hosting platform that the app connects to.
Report those to whoever runs them. If the app makes such a problem worse, that is in scope.

The README's "Security measures" section describes the protections the app already has.
