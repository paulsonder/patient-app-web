// Vaccination history shared by QR code, for a clinic or health worker (for example
// after moving country, or at a travel clinic). Works like the patient summary in
// summary.ts: the data travels inside the link after the "#", nothing is stored.
//
// This is an unsigned copy of what the provider shared, NOT a verifiable vaccination
// certificate. Proof of vaccination for travel (the WHO International Certificate of
// Vaccination or Prophylaxis) has to be signed by an issuer onboarded to WHO's Global
// Digital Health Certification Network; the app can only pass such credentials on.

import type { DataSource } from "../fhir/source";
import { text } from "../fhir/mappers";
import { decodePayload, encodePayload } from "./summary";

/** One dose: vaccine, date, dose ("2", "2/3" or the record's own text), lot, place, manufacturer, code system, code. */
export type VaxEntry = [string, string, string, string, string, string, string, string];

/** Compact vaccination history. Only what a clinician needs to identify the person and the doses. */
export interface VaxRecord {
  v: 1;
  k: "vax";
  at: string;
  src: string;
  /** Patient: name, birth date. */
  p: { n: string; b?: string };
  i: VaxEntry[];
}

const day = (s?: string) => (s ? s.slice(0, 10) : "");

function toEntry(i: fhir4.Immunization): VaxEntry {
  const p = i.protocolApplied?.[0];
  const dose = p?.doseNumberString ?? (p?.doseNumberPositiveInt ? (p.seriesDosesPositiveInt ? `${p.doseNumberPositiveInt}/${p.seriesDosesPositiveInt}` : String(p.doseNumberPositiveInt)) : "");
  const c = i.vaccineCode?.coding?.[0];
  return [text(i.vaccineCode), day(i.occurrenceDateTime), dose, i.lotNumber ?? "", i.location?.display ?? i.performer?.[0]?.actor?.display ?? "", i.manufacturer?.display ?? "", c?.system ?? "", c?.code ?? ""];
}

/** The patient and their completed vaccinations, oldest first. */
export async function loadVaccinations(source: DataSource) {
  const [patient, imms] = await Promise.all([
    source.getPatient().catch(() => undefined),
    (await source.supports("Immunization")) ? source.search<fhir4.Immunization>("Immunization") : Promise.resolve([] as fhir4.Immunization[]),
  ]);
  const name = patient?.name?.[0];
  return {
    patient: { n: name?.text || [name?.given?.join(" "), name?.family].filter(Boolean).join(" "), b: patient?.birthDate },
    entries: imms.filter((i) => i.status === "completed").map(toEntry).sort((a, b) => a[1].localeCompare(b[1])),
  };
}

export const buildVaxRecord = (src: string, patient: VaxRecord["p"], entries: VaxEntry[]): VaxRecord =>
  ({ v: 1, k: "vax", at: new Date().toISOString(), src, p: patient, i: entries });

export const encodeVaxRecord = (r: VaxRecord) => encodePayload(r);

export async function decodeVaxRecord(data: string): Promise<VaxRecord | null> {
  const r = await decodePayload<VaxRecord>(data);
  return r?.v === 1 && r.k === "vax" && r.p && Array.isArray(r.i) ? r : null;
}

/** The link the QR code opens. */
export const vaxUrl = (data: string) => `${window.location.origin}/vaccinations#d=${data}`;

/** The shared doses as a FHIR collection Bundle (Patient + Immunizations) for systems that want structured data. */
export function toVaxBundle(r: VaxRecord): fhir4.Bundle {
  const id = () => `urn:uuid:${crypto.randomUUID()}`;
  const pid = id();
  const patient: fhir4.Patient = { resourceType: "Patient", name: [{ text: r.p.n }], ...(r.p.b ? { birthDate: r.p.b } : {}) };
  const imms = r.i.map(([name, date, dose, lot, place, maker, system, code]): fhir4.Immunization => {
    const [n, of] = dose.split("/");
    const protocol = dose ? [/^\d+$/.test(n ?? "") ? { doseNumberPositiveInt: Number(n), ...(of && /^\d+$/.test(of) ? { seriesDosesPositiveInt: Number(of) } : {}) } : { doseNumberString: dose }] : undefined;
    return {
      resourceType: "Immunization",
      status: "completed",
      patient: { reference: pid },
      vaccineCode: { text: name, ...(code ? { coding: [{ ...(system ? { system } : {}), code, display: name }] } : {}) },
      ...(date ? { occurrenceDateTime: date } : { occurrenceString: "unknown" }),
      ...(lot ? { lotNumber: lot } : {}),
      ...(maker ? { manufacturer: { display: maker } } : {}),
      ...(place ? { location: { display: place } } : {}),
      ...(protocol ? { protocolApplied: protocol } : {}),
      primarySource: false,
      reportOrigin: { text: `${r.src} (shared by the patient)` },
    };
  });
  return {
    resourceType: "Bundle",
    type: "collection",
    timestamp: r.at,
    identifier: { system: "urn:ietf:rfc:3986", value: id() },
    entry: [{ fullUrl: pid, resource: patient }, ...imms.map((resource) => ({ fullUrl: id(), resource }))],
  };
}
