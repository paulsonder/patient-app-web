import { describe, expect, it } from "vitest";
import { demoFamily } from "../fhir/demoFamily";
import type { DataSource } from "../fhir/source";
import { buildSummary, decodeSummary, encodeSummary } from "./summary";
import { buildVaxRecord, decodeVaxRecord, encodeVaxRecord, loadVaccinations, toVaxBundle } from "./vaccinations";

const sourceFor = (i: number) => {
  const p = demoFamily[i]!;
  return {
    provider: { id: "demo", name: "Demo District Hospital", description: "", kind: "demo" },
    patientId: p.id,
    getPatient: async () => p.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient,
    search: async (type: string) => p.resources.filter((r) => r.resourceType === type),
    supports: async () => true,
  } as unknown as DataSource;
};

describe("shared vaccination history", () => {
  it("survives the trip through the link, with only the chosen vaccines", async () => {
    const { patient, entries } = await loadVaccinations(sourceFor(2)); // Grace, 9: childhood schedule
    expect(entries.length).toBeGreaterThan(1);
    expect(entries.map((e) => e[1])).toEqual([...entries.map((e) => e[1])].sort()); // oldest first
    const first = entries[0]![0];
    const chosen = entries.filter((e) => e[0] !== first);
    const rec = buildVaxRecord("Demo District Hospital", patient, chosen);
    const back = await decodeVaxRecord(await encodeVaxRecord(rec));
    expect(back).toEqual(rec);
    expect(back!.i.some((e) => e[0] === first)).toBe(false);
    expect(back!.p).not.toHaveProperty("g"); // nothing beyond name and birth date
  });

  it("fits every demo person's full history in a scannable code", async () => {
    for (const i of [0, 1, 2]) {
      const { patient, entries } = await loadVaccinations(sourceFor(i));
      const data = await encodeVaxRecord(buildVaxRecord("Demo District Hospital", patient, entries));
      expect(`https://patient-app-web.vercel.app/vaccinations#d=${data}`.length).toBeLessThan(1800);
    }
  });

  it("can't be mistaken for a patient summary, or the other way round", async () => {
    const { patient, entries } = await loadVaccinations(sourceFor(0));
    const vax = await encodeVaxRecord(buildVaxRecord("Demo", patient, entries));
    const ips = await encodeSummary(await buildSummary(sourceFor(0)));
    expect(await decodeSummary(vax)).toBeNull();
    expect(await decodeVaxRecord(ips)).toBeNull();
    expect(await decodeVaxRecord("not-a-link")).toBeNull();
  });

  it("exports a FHIR collection of the patient and their doses", async () => {
    const { patient, entries } = await loadVaccinations(sourceFor(2));
    const b = toVaxBundle(buildVaxRecord("Demo District Hospital", patient, entries));
    expect(b.type).toBe("collection");
    const imms = b.entry!.map((e) => e.resource!).filter((r): r is fhir4.Immunization => r.resourceType === "Immunization");
    expect(imms).toHaveLength(entries.length);
    expect(imms.every((i) => i.status === "completed" && i.primarySource === false && i.patient.reference === b.entry![0]!.fullUrl)).toBe(true);
    expect(imms.some((i) => i.vaccineCode.coding?.[0]?.code)).toBe(true);
  });
});
