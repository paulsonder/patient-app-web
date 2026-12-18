import { describe, expect, it } from "vitest";
import { demoResources } from "./demoData";
import { initials, patientName, safeLink, toDocument, sameDrug, text, toAllergy, toAppointment, toCondition, toMedicationStatement, toResult } from "./mappers";

const of = <T extends fhir4.FhirResource>(type: T["resourceType"]) => demoResources.filter((r) => r.resourceType === type) as T[];

describe("mappers", () => {
  it("reads names and initials", () => {
    const p = of<fhir4.Patient>("Patient")[0];
    expect(patientName(p)).toBe("John Doe");
    expect(initials("John Doe")).toBe("JD");
    expect(patientName(undefined)).toBe("Patient");
  });

  it("falls back from text to coding display to code", () => {
    expect(text({ text: "A" })).toBe("A");
    expect(text({ coding: [{ display: "B" }] })).toBe("B");
    expect(text({ coding: [{ code: "C" }] })).toBe("C");
    expect(text(undefined)).toBe("Unnamed");
  });

  it("flags high-risk allergies", () => {
    const a = of<fhir4.AllergyIntolerance>("AllergyIntolerance").map(toAllergy);
    expect(a.find((x) => x.name === "Penicillin")).toMatchObject({ tone: "error", risk: "High risk" });
    expect(a.find((x) => x.name === "Peanuts")?.unconfirmed).toBe(true);
  });

  it("splits active and resolved conditions", () => {
    const c = of<fhir4.Condition>("Condition").map(toCondition);
    expect(c.filter((x) => x.active)).toHaveLength(2);
    expect(c.find((x) => x.name === "Pneumonia")?.active).toBe(false);
  });

  it("derives result flags from interpretation or reference range", () => {
    const r = of<fhir4.Observation>("Observation").map(toResult);
    expect(r.find((x) => x.code === "4548-4")).toMatchObject({ flag: "High", tone: "error", unit: "%" });
    const noInterp = toResult({ resourceType: "Observation", status: "final", code: { text: "X" }, valueQuantity: { value: 3, unit: "u" }, referenceRange: [{ low: { value: 4 }, high: { value: 6 } }] });
    expect(noInterp.flag).toBe("Low");
    expect(noInterp.range).toBe("4–6 u");
  });

  it("finds the next upcoming appointment", () => {
    const a = of<fhir4.Appointment>("Appointment").map(toAppointment);
    const upcoming = a.filter((x) => x.upcoming);
    expect(upcoming).toHaveLength(2);
    expect(upcoming.find((x) => x.id === "appt-1")?.where).toMatch(/Outpatients/);
    expect(a.find((x) => x.id === "appt-3")?.status).toBe("Attended");
  });

  it("copes with near-empty resources", () => {
    expect(() => toAllergy({ resourceType: "AllergyIntolerance", patient: { reference: "Patient/x" } })).not.toThrow();
    expect(toAppointment({ resourceType: "Appointment", status: "booked", participant: [] }).title).toBe("Appointment");
  });
});

describe("medication detail", () => {
  it("maps reason, dates, stop reason and as-needed", () => {
    const meds = of<fhir4.MedicationStatement>("MedicationStatement").map(toMedicationStatement);
    const metformin = meds.find((m) => m.name.startsWith("Metformin"))!;
    expect(metformin).toMatchObject({ active: true, status: "Taking now", reason: "Type 2 diabetes", route: "By mouth" });
    const ibu = meds.find((m) => m.name.startsWith("Ibuprofen"))!;
    expect(ibu).toMatchObject({ active: false, status: "Stopped", stopReason: "Stomach upset", asNeeded: true });
    expect(ibu.stopped).not.toBe("");
  });
  it("matches a medicine to its prescription by drug name", () => {
    expect(sameDrug("Metformin 500 mg", "Metformin 500 mg tablets")).toBe(true);
    expect(sameDrug("Ramipril 5 mg", "Metformin 500 mg tablets")).toBe(false);
  });
});

describe("document links", () => {
  it("opens only https addresses", () => {
    expect(safeLink("https://example.org/doc.pdf")).toBe("https://example.org/doc.pdf");
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("JaVaScRiPt:alert(1)")).toBeUndefined();
    expect(safeLink("data:text/html,<script>alert(1)</script>")).toBeUndefined();
    expect(safeLink("http://example.org/doc.pdf")).toBeUndefined();
    expect(safeLink("Binary/123")).toBeUndefined();
    expect(safeLink(undefined)).toBeUndefined();
  });
  it("drops an unsafe attachment address from a document", () => {
    const d = toDocument({ resourceType: "DocumentReference", status: "current", content: [{ attachment: { url: "javascript:alert(1)" } }] });
    expect(d.url).toBeUndefined();
  });
});
