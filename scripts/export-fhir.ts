// Export the demo family as FHIR R4 transaction Bundles (one file per person).
// Load one into any FHIR R4 server with:
//   curl -X POST -H "Content-Type: application/fhir+json" --data @fhir/demo/demo-john-doe.json https://your-server/fhir
// Dates in the demo are relative to "today", so re-run this to refresh them.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { demoFamily } from "../src/fhir/demoFamily";

const OUT = join(import.meta.dirname, "..", "fhir", "demo");
const BASE = "http://example.org/fhir"; // fullUrl base; references stay relative (Patient/…)

mkdirSync(OUT, { recursive: true });

for (const person of demoFamily) {
  const entries = person.resources.map((resource) => ({
    fullUrl: `${BASE}/${resource.resourceType}/${resource.id}`,
    resource,
    request: { method: "PUT" as const, url: `${resource.resourceType}/${resource.id}` },
  }));
  const bundle: fhir4.Bundle = {
    resourceType: "Bundle",
    id: `${person.id}-transaction`,
    meta: { tag: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ActReason", code: "HTEST", display: "test health data" }] },
    type: "transaction",
    entry: entries,
  };
  const file = join(OUT, `${person.id}.json`);
  writeFileSync(file, JSON.stringify(bundle, null, 2) + "\n");
  console.log(`wrote ${file} (${entries.length} resources)`);
}
