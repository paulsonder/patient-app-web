// Notices for the code systems the app's demo data uses and the app displays. Shown in
// Settings → About → Terminology notices, and kept in sync with NOTICE and the README.
// They stay in English: they are legal notices from the code systems' owners.

export interface TerminologyNotice { name: string; use: string; notice: string; link: string }

export const terminologyNotices: TerminologyNotice[] = [
  {
    name: "LOINC",
    use: "Lab tests, document and imaging types",
    notice: "This material contains content from LOINC (https://loinc.org). LOINC is copyright © 1995-2026, Regenstrief Institute, Inc. and the Logical Observation Identifiers Names and Codes (LOINC) Committee and is available at no cost under the license at https://loinc.org/license. LOINC® is a registered United States trademark of Regenstrief Institute, Inc.",
    link: "https://loinc.org/license",
  },
  {
    name: "SNOMED CT",
    use: "Conditions and allergy substances",
    notice: "SNOMED CT® is a registered trademark of SNOMED International. This app uses SNOMED CT concept identifiers and terms from the SNOMED International Global Patient Set (GPS), © SNOMED International, available free under a Creative Commons licence. The app only stores and displays codes and terms, which the GPS allows without a SNOMED CT licence. Uses that depend on SNOMED CT's hierarchies or logic need a licence from SNOMED International.",
    link: "https://gps.snomed.org",
  },
  {
    name: "WHO ATC",
    use: "Medicine classes",
    notice: "ATC codes are from the Anatomical Therapeutic Chemical (ATC) classification, WHO Collaborating Centre for Drug Statistics Methodology, Oslo, Norway. They are used as reference codes only and are not modified. Copying and distributing the ATC index for commercial purposes is not allowed.",
    link: "https://atcddd.fhi.no/copyright_disclaimer/",
  },
  {
    name: "CVX",
    use: "Vaccines",
    notice: "CVX (vaccines administered) codes are developed and maintained by the US Centers for Disease Control and Prevention (CDC) and are in the public domain.",
    link: "https://www2a.cdc.gov/vaccines/iis/iisstandards/vaccines.asp?rpt=cvx",
  },
  {
    name: "UCUM",
    use: "Units of measure",
    notice: "This product includes all or a portion of the UCUM table, UCUM codes, and UCUM definitions or is derived from it, subject to a license from Regenstrief Institute, Inc. and The UCUM Organization. Your use of the UCUM table, UCUM codes, UCUM definitions also is subject to this license, a copy of which is available at https://ucum.org/license. UCUM is copyright © 1999-2024, Regenstrief Institute, Inc.",
    link: "https://ucum.org/license",
  },
];
