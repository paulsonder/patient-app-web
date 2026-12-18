import { describe, expect, it } from "vitest";
import { demoFamily } from "../fhir/demoFamily";
import type { DataSource } from "../fhir/source";
import { buildSummary, decodePayload, decodeSummary, encodePayload, encodeSummary, toIpsBundle } from "./summary";

const john = demoFamily[0]!;
const source = {
  provider: { id: "demo", name: "Demo District Hospital", description: "", kind: "demo" },
  patientId: john.id,
  getPatient: async () => john.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient,
  search: async (type: string) => john.resources.filter((r) => r.resourceType === type),
  supports: async () => true,
} as unknown as DataSource;

describe("shared patient summary", () => {
  it("survives the trip through the link", async () => {
    const s = await buildSummary(source);
    expect(s.p.n).toBe("John Doe");
    expect(s.a.length).toBeGreaterThan(0);
    const data = await encodeSummary(s);
    expect(data).toMatch(/^[A-Za-z0-9_-]+$/); // safe in a URL fragment
    expect(await decodeSummary(data)).toEqual(s);
  });

  it("fits in a QR code that can still be scanned", async () => {
    const data = await encodeSummary(await buildSummary(source));
    expect(`https://patient-app-web.vercel.app/ips#d=${data}`.length).toBeLessThan(1800);
  });

  it("rejects a damaged link", async () => {
    expect(await decodeSummary("not-a-summary")).toBeNull();
  });

  it("expands into a FHIR IPS document", async () => {
    const b = toIpsBundle(await buildSummary(source));
    expect(b.type).toBe("document");
    const comp = b.entry![0]!.resource as fhir4.Composition;
    expect(comp.resourceType).toBe("Composition");
    expect(comp.type.coding![0]!.code).toBe("60591-5");
    // The three sections IPS requires, and every entry they point to is in the bundle.
    const codes = comp.section!.map((s) => s.code!.coding![0]!.code);
    expect(codes).toEqual(expect.arrayContaining(["48765-2", "11450-4", "10160-0"]));
    const urls = new Set(b.entry!.map((e) => e.fullUrl));
    for (const s of comp.section!) for (const e of s.entry ?? []) expect(urls.has(e.reference)).toBe(true);
  });
});

describe("shared link limits", () => {
  it("refuses a link that expands to more than 1 MB", async () => {
    const bomb = await encodePayload({ v: 1, x: "a".repeat(2_000_000) });
    expect(bomb.length).toBeLessThan(20_000);
    expect(await decodePayload(bomb)).toBeNull();
  });
  it("refuses a link that is too long", async () => {
    expect(await decodePayload("A".repeat(20_001))).toBeNull();
  });
  it("still reads an ordinary payload", async () => {
    expect(await decodePayload(await encodePayload({ v: 1, n: "x" }))).toEqual({ v: 1, n: "x" });
  });
});
