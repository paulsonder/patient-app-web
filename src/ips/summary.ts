// Patient summary shared by QR code, organised by the HL7 International Patient
// Summary (IPS) sections.
//
// The summary travels inside the link itself, after the "#": browsers never send
// that part to a server, so nothing is uploaded or stored. The trade-off is size:
// a QR code holds a few kilobytes at most, so the payload is a compact form of
// the IPS data, compressed. The provider's page expands it again and can download
// it as a FHIR IPS document Bundle.
//
// A production deployment would more likely use SMART Health Links (an encrypted
// payload hosted by the provider); this keeps the demo free of any backend.

import type { DataSource } from "../fhir/source";
import { isLab, text } from "../fhir/mappers";

const code = (cc?: fhir4.CodeableConcept) => cc?.coding?.[0]?.code ?? "";

/** Compact IPS. Short keys keep the QR code small; values are as the provider recorded them. */
export interface Summary {
  v: 1;
  /** Created at (ISO date-time) and by which provider. */
  at: string;
  src: string;
  /** Patient: name, birth date, administrative gender. */
  p: { n: string; b?: string; g?: string };
  /** Allergies: substance, criticality (FHIR code), reaction, verification status. */
  a: [string, string, string, string][];
  /** Problems: name, clinical status (FHIR code), onset, abatement. */
  c: [string, string, string, string][];
  /** Medications: name, dosage text, status (FHIR code). */
  m: [string, string, string][];
  /** Immunizations: vaccine, date. */
  i: [string, string][];
  /** Results (latest per test): name, value, unit, interpretation code, date, reference range. */
  r: [string, string, string, string, string, string][];
}

const day = (s?: string) => (s ? s.slice(0, 10) : "");

export async function buildSummary(source: DataSource, maxResults = 8): Promise<Summary> {
  const get = async <T extends fhir4.Resource>(type: T["resourceType"], query?: string) =>
    (await source.supports(type as fhir4.FhirResource["resourceType"])) ? source.search<T>(type, query).catch(() => [] as T[]) : [];
  const [patient, allergies, conditions, meds, imms, obs] = await Promise.all([
    source.getPatient().catch(() => undefined),
    get<fhir4.AllergyIntolerance>("AllergyIntolerance"),
    get<fhir4.Condition>("Condition"),
    get<fhir4.MedicationStatement>("MedicationStatement"),
    get<fhir4.Immunization>("Immunization"),
    get<fhir4.Observation>("Observation", "category=laboratory&_sort=-date&_count=100"),
  ]);
  const name = patient?.name?.[0];
  // Latest result for each test.
  const latest = new Map<string, fhir4.Observation>();
  for (const o of obs.filter(isLab).sort((x, y) => (y.effectiveDateTime ?? "").localeCompare(x.effectiveDateTime ?? ""))) {
    const k = o.code?.coding?.[0]?.code ?? text(o.code);
    if (!latest.has(k)) latest.set(k, o);
  }
  return {
    v: 1,
    at: new Date().toISOString(),
    src: source.provider.name,
    p: { n: name?.text || [name?.given?.join(" "), name?.family].filter(Boolean).join(" "), b: patient?.birthDate, g: patient?.gender },
    a: allergies
      .filter((a) => code(a.verificationStatus) !== "entered-in-error" && code(a.verificationStatus) !== "refuted")
      .map((a) => [text(a.code), a.criticality ?? "", a.reaction?.[0]?.manifestation?.map((m) => text(m)).join(", ") ?? "", code(a.verificationStatus)]),
    c: conditions
      .filter((c) => code(c.verificationStatus) !== "entered-in-error")
      .map((c) => [text(c.code), code(c.clinicalStatus), day(c.onsetDateTime), day(c.abatementDateTime)]),
    m: meds
      .filter((m) => m.status !== "entered-in-error")
      .map((m) => [m.medicationCodeableConcept ? text(m.medicationCodeableConcept) : m.medicationReference?.display ?? "", m.dosage?.[0]?.text ?? "", m.status]),
    i: imms.filter((i) => i.status === "completed").map((i) => [text(i.vaccineCode), day(i.occurrenceDateTime)]),
    r: [...latest.values()].slice(0, maxResults).map((o) => {
      const rr = o.referenceRange?.[0];
      const range = rr?.text ?? (rr?.low?.value !== undefined && rr?.high?.value !== undefined ? `${rr.low.value}–${rr.high.value}` : "");
      return [text(o.code), o.valueQuantity?.value !== undefined ? String(o.valueQuantity.value) : o.valueString ?? "", o.valueQuantity?.unit ?? "", code(o.interpretation?.[0]), day(o.effectiveDateTime ?? o.issued), range];
    }),
  };
}

// ---------- encoding: JSON → deflate → base64url ----------
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer();
  return new Uint8Array(out);
}

/** Any shared payload (patient summary or vaccination history) → compressed base64url for a link. */
export async function encodePayload(value: unknown): Promise<string> {
  return b64url(await pipe(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream("deflate-raw")));
}

/** Far more than any real summary; stops a crafted link from expanding until the tab freezes. */
const MAX_LINK_CHARS = 20_000;
const MAX_DECODED_BYTES = 1_000_000;

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_DECODED_BYTES) {
      await reader.cancel();
      throw new Error("Shared link is too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export async function decodePayload<T>(data: string): Promise<T | null> {
  try {
    if (data.length > MAX_LINK_CHARS) return null;
    return JSON.parse(new TextDecoder().decode(await inflate(fromB64url(data)))) as T;
  } catch {
    return null;
  }
}

export const encodeSummary = (s: Summary) => encodePayload(s);

export async function decodeSummary(data: string): Promise<Summary | null> {
  const s = await decodePayload<Summary & { k?: string }>(data);
  return s?.v === 1 && s.p && !s.k ? s : null;
}

/** The link the QR code opens: the provider's view, with the summary after the "#". */
export const summaryUrl = (data: string) => `${window.location.origin}/ips#d=${data}`;

// ---------- FHIR IPS document Bundle, for providers who want the structured data ----------
const LOINC = "http://loinc.org";
export function toIpsBundle(s: Summary): fhir4.Bundle {
  const id = () => `urn:uuid:${crypto.randomUUID()}`;
  const pid = id();
  const patient: fhir4.Patient = { resourceType: "Patient", name: [{ text: s.p.n }], birthDate: s.p.b, gender: s.p.g as fhir4.Patient["gender"] };
  const subject = { reference: pid };
  const concept = (t: string) => ({ text: t });
  const entries: { fullUrl: string; resource: fhir4.FhirResource }[] = [{ fullUrl: pid, resource: patient }];
  const add = (r: fhir4.FhirResource) => { const fullUrl = id(); entries.push({ fullUrl, resource: r }); return { reference: fullUrl }; };
  const none = (what: string) => ({ status: "generated" as const, div: `<div xmlns="http://www.w3.org/1999/xhtml">No ${what} information shared.</div>` });
  const list = (items: string[]) => ({ status: "generated" as const, div: `<div xmlns="http://www.w3.org/1999/xhtml"><ul>${items.map((t) => `<li>${t.replace(/[<&]/g, (c) => (c === "<" ? "&lt;" : "&amp;"))}</li>`).join("")}</ul></div>` });

  const section = (title: string, loinc: string, refs: { reference: string }[], items: string[]): fhir4.CompositionSection => ({
    title,
    code: { coding: [{ system: LOINC, code: loinc }] },
    text: refs.length ? list(items) : none(title.toLowerCase()),
    ...(refs.length ? { entry: refs } : { emptyReason: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/list-empty-reason", code: "unavailable" }] } }),
  });

  const allergies = s.a.map(([name, crit, reaction, ver]) => add({ resourceType: "AllergyIntolerance", patient: subject, code: concept(name), ...(crit ? { criticality: crit as fhir4.AllergyIntolerance["criticality"] } : {}), ...(ver ? { verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification", code: ver }] } } : {}), ...(reaction ? { reaction: [{ manifestation: [concept(reaction)] }] } : {}) }));
  const problems = s.c.map(([name, status, onset, end]) => add({ resourceType: "Condition", subject, code: concept(name), ...(status ? { clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: status }] } } : {}), ...(onset ? { onsetDateTime: onset } : {}), ...(end ? { abatementDateTime: end } : {}) }));
  const meds = s.m.map(([name, dose, status]) => add({ resourceType: "MedicationStatement", subject, status: (status || "unknown") as fhir4.MedicationStatement["status"], medicationCodeableConcept: concept(name), ...(dose ? { dosage: [{ text: dose }] } : {}) }));
  const imms = s.i.map(([name, date]) => add({ resourceType: "Immunization", patient: subject, status: "completed", vaccineCode: concept(name), occurrenceDateTime: date || undefined } as fhir4.Immunization));
  const results = s.r.map(([name, value, unit, interp, date]) => add({ resourceType: "Observation", subject, status: "final", category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }] }], code: concept(name), ...(value !== "" && !isNaN(Number(value)) ? { valueQuantity: { value: Number(value), unit } } : { valueString: value }), ...(interp ? { interpretation: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation", code: interp }] }] } : {}), ...(date ? { effectiveDateTime: date } : {}) }));

  const composition: fhir4.Composition = {
    resourceType: "Composition",
    status: "final",
    type: { coding: [{ system: LOINC, code: "60591-5", display: "Patient summary Document" }] },
    subject,
    date: s.at,
    author: [{ display: `${s.src} (shared by the patient)` }],
    title: `Patient summary – ${s.p.n}`,
    section: [
      section("Allergies and intolerances", "48765-2", allergies, s.a.map((a) => a[0])),
      section("Problem list", "11450-4", problems, s.c.map((c) => c[0])),
      section("Medication summary", "10160-0", meds, s.m.map((m) => [m[0], m[1]].filter(Boolean).join(" – "))),
      section("Immunizations", "11369-6", imms, s.i.map((i) => [i[0], i[1]].filter(Boolean).join(" – "))),
      section("Results", "30954-2", results, s.r.map((r) => `${r[0]}: ${r[1]} ${r[2]}`.trim())),
    ],
  };
  return {
    resourceType: "Bundle",
    type: "document",
    timestamp: s.at,
    identifier: { system: "urn:ietf:rfc:3986", value: id() },
    entry: [{ fullUrl: id(), resource: composition }, ...entries],
  };
}
