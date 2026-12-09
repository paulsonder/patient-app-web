import FHIR from "fhirclient/browser";
import type Client from "fhirclient/Client";
import { providers, type Provider } from "../config";
import { demoResources, DEMO_PATIENT_ID } from "./demoData";

// One interface for every place data can come from. Screens never talk to
// fhirclient directly, so a new source (e.g. a backend-for-frontend) only
// needs to implement this.
export interface DataSource {
  kind: "demo" | "smart";
  provider: Provider;
  patientId: string;
  getPatient(): Promise<fhir4.Patient>;
  search<T extends fhir4.Resource>(type: T["resourceType"], query?: string): Promise<T[]>;
  supports(type: fhir4.FhirResource["resourceType"]): Promise<boolean>;
}

const PROVIDER_KEY = "fpa.provider";

function store(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode) — session lasts until reload */
  }
}
function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

// ---------- demo ----------
class DemoSource implements DataSource {
  kind = "demo" as const;
  patientId = DEMO_PATIENT_ID;
  constructor(public provider: Provider) {}
  async getPatient() {
    return demoResources.find((r) => r.resourceType === "Patient") as fhir4.Patient;
  }
  async search<T extends fhir4.Resource>(type: T["resourceType"]) {
    await new Promise((r) => setTimeout(r, 250)); // feel like a network call
    return demoResources.filter((r) => r.resourceType === type) as unknown as T[];
  }
  async supports(type: string) {
    // The demo provider deliberately shares no billing, to show the
    // "not available from your provider" state.
    return type !== "Invoice";
  }
}

// ---------- SMART on FHIR ----------
class SmartSource implements DataSource {
  kind = "smart" as const;
  private capability?: Promise<Set<string>>;
  constructor(public provider: Provider, private client: Client) {}
  get patientId() {
    return this.client.patient.id ?? "";
  }
  getPatient() {
    return this.client.patient.read() as Promise<fhir4.Patient>;
  }
  async search<T extends fhir4.Resource>(type: T["resourceType"], query = "") {
    const sep = query ? "&" : "";
    const url = `${type}?patient=${encodeURIComponent(this.patientId)}${sep}${query}`;
    const result = await this.client.request<T[]>(url, { pageLimit: 3, flat: true });
    return (Array.isArray(result) ? result : []).filter((r) => r && r.resourceType === type);
  }
  supports(type: string) {
    if (!this.capability) {
      this.capability = this.client
        .request<fhir4.CapabilityStatement>("metadata")
        .then((cs) => new Set((cs.rest?.[0]?.resource ?? []).map((r) => r.type)))
        .catch(() => new Set<string>(["*"]));
    }
    return this.capability.then((s) => s.has("*") || s.has(type));
  }
}

// ---------- session ----------
export async function startLaunch(provider: Provider) {
  store(PROVIDER_KEY, provider.id);
  if (provider.kind === "demo") return;
  await FHIR.oauth2.authorize({
    iss: provider.iss,
    clientId: provider.clientId,
    scope: provider.scope,
    redirectUri: `${window.location.origin}/callback`,
    pkceMode: "ifSupported",
  });
}

export async function resumeSession(): Promise<DataSource | null> {
  const id = read(PROVIDER_KEY);
  const provider = providers.find((p) => p.id === id);
  if (!provider) return null;
  if (provider.kind === "demo") return new DemoSource(provider);
  try {
    const client = await FHIR.oauth2.ready();
    return new SmartSource(provider, client);
  } catch {
    store(PROVIDER_KEY, null);
    return null;
  }
}

export function endSession() {
  store(PROVIDER_KEY, null);
  try {
    // fhirclient keeps its state under SMART_KEY and the state id.
    const key = sessionStorage.getItem("SMART_KEY");
    if (key) sessionStorage.removeItem(JSON.parse(key));
    sessionStorage.removeItem("SMART_KEY");
  } catch {
    /* ignore */
  }
}
