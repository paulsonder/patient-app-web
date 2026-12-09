// Synthetic demo family: John Doe (the signed-in person) and two children he can
// view as a parent. No real people. Dates are relative to today.
import { demoResources, DEMO_PATIENT_ID } from "./demoData";
import { withStandardCodes } from "./demoCodes";

export interface DemoPerson {
  id: string;
  relation: "self" | "child";
  resources: fhir4.FhirResource[];
}

const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number, time = "09:00:00") => new Date(Date.now() + offsetDays * day).toISOString().slice(0, 10) + `T${time}Z`;
const date = (offsetDays: number) => iso(offsetDays).slice(0, 10);
const yearsAgo = (y: number, extraDays = 0) => date(-Math.round(y * 365.25) - extraDays);
const active = (system: string) => ({ coding: [{ system, code: "active" }] });
const CLIN_ALLERGY = "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical";
const CLIN_COND = "http://terminology.hl7.org/CodeSystem/condition-clinical";

function person(id: string, given: string, birthDate: string, gender: "female" | "male", resources: (ref: fhir4.Reference) => fhir4.FhirResource[]): fhir4.FhirResource[] {
  const ref = { reference: `Patient/${id}` };
  return [
    { resourceType: "Patient", id, name: [{ given: [given], family: "Doe", text: `${given} Doe` }], gender, birthDate, managingOrganization: { display: "Acme District Hospital" } },
    ...resources(ref),
  ];
}

const appt = (id: string, ref: fhir4.Reference, name: string, at: number, title: string, who: string, where: string, status: fhir4.Appointment["status"] = "booked", instruction?: string): fhir4.Appointment => ({
  resourceType: "Appointment",
  id,
  status,
  start: iso(at, "10:30:00"),
  end: iso(at, "11:00:00"),
  description: title,
  ...(instruction ? { patientInstruction: instruction } : {}),
  participant: [
    { actor: { ...ref, display: name }, status: "accepted" },
    { actor: { display: who }, status: "accepted" },
    { actor: { display: where }, status: "accepted" },
  ],
});

const vaccine = (id: string, ref: fhir4.Reference, name: string, at: number, dose: string, place = "Riverside Health Centre"): fhir4.Immunization => ({
  resourceType: "Immunization",
  id,
  patient: ref,
  status: "completed",
  vaccineCode: { text: name },
  occurrenceDateTime: iso(at),
  protocolApplied: [{ doseNumberString: dose }],
  location: { display: place },
});

const doc = (id: string, ref: fhir4.Reference, title: string, at: number, author: string): fhir4.DocumentReference => ({
  resourceType: "DocumentReference",
  id,
  status: "current",
  subject: ref,
  type: { text: title },
  date: iso(at),
  author: [{ display: author }],
  content: [{ attachment: { contentType: "application/pdf", title } }],
});

// ---------- Lily Doe, 2 years ----------
const LILY = "demo-lily-doe";
const lily = person(LILY, "Lily", yearsAgo(2, 40), "female", (ref) => [
  {
    resourceType: "AllergyIntolerance", id: "lily-allergy-0", patient: ref, code: { text: "Egg" }, category: ["food"], criticality: "low",
    clinicalStatus: active(CLIN_ALLERGY),
    verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification", code: "confirmed" }] },
    reaction: [{ manifestation: [{ text: "Rash around the mouth" }] }],
  },
  { resourceType: "Condition", id: "lily-cond-0", subject: ref, code: { text: "Eczema" }, clinicalStatus: active(CLIN_COND), onsetDateTime: yearsAgo(1, 60), recorder: { display: "Dr. Priya Shah" } },
  {
    resourceType: "MedicationStatement", id: "lily-med-0", subject: ref, status: "active",
    medicationCodeableConcept: { text: "Emollient cream" },
    dosage: [{ text: "Apply to dry skin at least twice a day", route: { text: "On the skin" } }],
    effectivePeriod: { start: date(-420) }, reasonCode: [{ text: "Eczema" }],
    informationSource: { display: "Dr. Priya Shah" },
  },
  {
    resourceType: "MedicationRequest", id: "lily-rx-0", subject: ref, status: "active", intent: "order",
    medicationCodeableConcept: { text: "Emollient cream 500 g" }, dosageInstruction: [{ text: "Apply to dry skin at least twice a day" }],
    authoredOn: date(-30), requester: { display: "Dr. Priya Shah" },
    dispenseRequest: { numberOfRepeatsAllowed: 3, validityPeriod: { start: date(-30), end: date(150) } },
  },
  vaccine("lily-imm-0", ref, "6-in-1 (DTaP/IPV/Hib/HepB)", -600, "Dose 3 of 3"),
  vaccine("lily-imm-1", ref, "Pneumococcal (PCV)", -380, "Booster"),
  vaccine("lily-imm-2", ref, "Measles, mumps, rubella (MMR)", -370, "Dose 1 of 2"),
  vaccine("lily-imm-3", ref, "Meningitis B", -370, "Booster"),
  appt("lily-appt-0", ref, "Lily Doe", 9, "2-year development review", "Health visitor team", "Riverside Health Centre, Children’s clinic", "booked", "Bring the red book (personal child health record)."),
  appt("lily-appt-1", ref, "Lily Doe", -95, "Eczema follow-up", "Dr. Priya Shah", "Riverside Health Centre", "fulfilled"),
  doc("lily-doc-0", ref, "Eczema care plan", -95, "Riverside Health Centre"),
  doc("lily-doc-1", ref, "1-year review summary", -400, "Health visitor team"),
]);

// ---------- Grace Doe, 9 years ----------
const GRACE = "demo-grace-doe";
const grace = person(GRACE, "Grace", yearsAgo(9, 120), "female", (ref) => [
  {
    resourceType: "AllergyIntolerance", id: "grace-allergy-0", patient: ref, code: { text: "Cat dander" }, category: ["environment"], criticality: "low",
    clinicalStatus: active(CLIN_ALLERGY),
    verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification", code: "confirmed" }] },
    reaction: [{ manifestation: [{ text: "Wheezing, itchy eyes" }] }],
  },
  { resourceType: "Condition", id: "grace-cond-0", subject: ref, code: { text: "Asthma" }, clinicalStatus: active(CLIN_COND), onsetDateTime: yearsAgo(4), recorder: { display: "Dr. Priya Shah" } },
  { resourceType: "Condition", id: "grace-cond-1", subject: ref, code: { text: "Chickenpox" }, clinicalStatus: { coding: [{ system: CLIN_COND, code: "resolved" }] }, onsetDateTime: yearsAgo(5), abatementDateTime: yearsAgo(5, -21) },
  {
    resourceType: "MedicationStatement", id: "grace-med-0", subject: ref, status: "active",
    medicationCodeableConcept: { text: "Salbutamol inhaler (blue)" },
    dosage: [{ text: "1–2 puffs when needed for wheeze", route: { text: "Inhaled, with a spacer" }, asNeededBoolean: true }],
    effectivePeriod: { start: date(-1400) }, reasonCode: [{ text: "Asthma" }],
    note: [{ text: "Keep one at school." }], informationSource: { display: "Dr. Priya Shah" },
  },
  {
    resourceType: "MedicationStatement", id: "grace-med-1", subject: ref, status: "active",
    medicationCodeableConcept: { text: "Beclometasone inhaler (brown)" },
    dosage: [{ text: "2 puffs twice a day, every day", route: { text: "Inhaled, with a spacer" } }],
    effectivePeriod: { start: date(-700) }, reasonCode: [{ text: "Asthma (preventer)" }],
    note: [{ text: "Rinse mouth after use." }], informationSource: { display: "Dr. Priya Shah" },
  },
  {
    resourceType: "MedicationRequest", id: "grace-rx-0", subject: ref, status: "active", intent: "order",
    medicationCodeableConcept: { text: "Salbutamol 100 mcg inhaler" }, dosageInstruction: [{ text: "1–2 puffs when needed" }],
    authoredOn: date(-45), requester: { display: "Dr. Priya Shah" },
    dispenseRequest: { numberOfRepeatsAllowed: 6, validityPeriod: { start: date(-45), end: date(320) } },
  },
  {
    resourceType: "MedicationRequest", id: "grace-rx-1", subject: ref, status: "active", intent: "order",
    medicationCodeableConcept: { text: "Beclometasone 100 mcg inhaler" }, dosageInstruction: [{ text: "2 puffs twice a day" }],
    authoredOn: date(-45), requester: { display: "Dr. Priya Shah" },
    dispenseRequest: { numberOfRepeatsAllowed: 6, validityPeriod: { start: date(-45), end: date(320) } },
  },
  vaccine("grace-imm-0", ref, "Influenza (nasal spray)", -70, "Annual dose"),
  vaccine("grace-imm-1", ref, "4-in-1 pre-school booster", -2000, "Booster"),
  vaccine("grace-imm-2", ref, "Measles, mumps, rubella (MMR)", -2000, "Dose 2 of 2"),
  appt("grace-appt-0", ref, "Grace Doe", 16, "Annual asthma review", "Asthma nurse", "Riverside Health Centre, Room 4", "booked", "Bring both inhalers and the spacer."),
  appt("grace-appt-1", ref, "Grace Doe", -200, "Asthma review", "Asthma nurse", "Riverside Health Centre", "fulfilled"),
  doc("grace-doc-0", ref, "Asthma action plan", -200, "Riverside Health Centre"),
  doc("grace-doc-1", ref, "School medication letter", -190, "Dr. Priya Shah"),
]);

export const demoFamily: DemoPerson[] = [
  { id: DEMO_PATIENT_ID, relation: "self", resources: withStandardCodes(demoResources) },
  { id: LILY, relation: "child", resources: withStandardCodes(lily) },
  { id: GRACE, relation: "child", resources: withStandardCodes(grace) },
];
