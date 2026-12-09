import { describe, expect, it, beforeEach } from "vitest";
import { demoFamily } from "./demoFamily";
import { ageYears, patientName } from "./mappers";

describe("demo family", () => {
  it("has the signed-in person first, then two children", () => {
    expect(demoFamily.map((p) => p.relation)).toEqual(["self", "child", "child"]);
    const names = demoFamily.map((p) => patientName(p.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient));
    expect(names).toEqual(["John Doe", "Lily Doe", "Grace Doe"]);
  });

  it("keeps each person's records separate", () => {
    for (const p of demoFamily) {
      for (const r of p.resources) {
        if (r.resourceType === "Patient") continue;
        const ref = (r as { subject?: fhir4.Reference; patient?: fhir4.Reference }).subject ?? (r as { patient?: fhir4.Reference }).patient;
        const owner = (r as fhir4.Appointment).participant?.find((x) => x.actor?.reference?.startsWith("Patient/"))?.actor;
        expect((ref ?? owner)?.reference).toBe(`Patient/${p.id}`);
      }
    }
  });

  it("works out ages", () => {
    const lily = demoFamily[1]!.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient;
    const grace = demoFamily[2]!.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient;
    expect(ageYears(lily.birthDate)).toBe(2);
    expect(ageYears(grace.birthDate)).toBe(9);
  });
});

describe("demo source switching", () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    globalThis.sessionStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] } as Storage;
  });
  it("lists people and returns a source for the chosen child", async () => {
    const { providers } = await import("../config");
    const { startLaunch, resumeSession } = await import("./source");
    await startLaunch(providers.find((p) => p.kind === "demo")!);
    const src = (await resumeSession())!;
    const people = await src.listPatients();
    expect(people[0]).toMatchObject({ name: "John Doe", relation: "You", isSelf: true });
    expect(people[2]).toMatchObject({ name: "Grace Doe", relation: "Child · 9 years" });
    const grace = src.withPatient(people[2]!.id);
    const meds = await grace.search<fhir4.MedicationStatement>("MedicationStatement");
    expect(meds.map((m) => m.medicationCodeableConcept?.text)).toContain("Salbutamol inhaler (blue)");
    // the choice survives a reload
    expect((await resumeSession())!.patientId).toBe(people[2]!.id);
  });
});

describe("standard codes", () => {
  const coded: Record<string, (r: any) => fhir4.CodeableConcept | undefined> = {
    Condition: (r) => r.code,
    AllergyIntolerance: (r) => r.code,
    MedicationStatement: (r) => r.medicationCodeableConcept,
    MedicationRequest: (r) => r.medicationCodeableConcept,
    Immunization: (r) => r.vaccineCode,
    Observation: (r) => r.code,
    DocumentReference: (r) => r.type,
    DiagnosticReport: (r) => r.code,
  };
  it("codes every clinical concept in the demo family (except generic emollients)", () => {
    const missing: string[] = [];
    for (const p of demoFamily)
      for (const r of p.resources) {
        const cc = coded[r.resourceType]?.(r);
        if (cc && !cc.text?.startsWith("Emollient") && !cc.coding?.some((c) => c.system && c.code)) missing.push(`${r.resourceType}/${r.id} ${cc.text}`);
      }
    expect(missing).toEqual([]);
  });
});
