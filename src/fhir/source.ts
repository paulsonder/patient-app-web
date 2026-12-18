import FHIR from "fhirclient/browser";
import type Client from "fhirclient/Client";
import { providers, type Provider } from "../config";
import { DEMO_PATIENT_ID } from "./demoData";
import { demoFamily } from "./demoFamily";
import { ageYears, patientName } from "./mappers";
import { t, tn } from "../i18n";

/** Someone whose record this session can show. */
export interface PatientChoice {
  id: string;
  name: string;
  relation: string; // "You", "Child · 9 years"
  isSelf: boolean;
}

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
  /** People this sign-in may view (the signed-in person first). */
  listPatients(): Promise<PatientChoice[]>;
  /** A source for another person from listPatients(). */
  withPatient(id: string): DataSource;
}

const PROVIDER_KEY = "fpa.provider";
const PATIENT_KEY = "fpa.patient";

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
  constructor(public provider: Provider, public patientId: string = DEMO_PATIENT_ID) {}
  private get resources() {
    return (demoFamily.find((p) => p.id === this.patientId) ?? demoFamily[0]!).resources;
  }
  async getPatient() {
    return this.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient;
  }
  async search<T extends fhir4.Resource>(type: T["resourceType"]) {
    await new Promise((r) => setTimeout(r, 250)); // feel like a network call
    return this.resources.filter((r) => r.resourceType === type) as unknown as T[];
  }
  async listPatients() {
    return demoFamily.map((p) => {
      const pt = p.resources.find((r) => r.resourceType === "Patient") as fhir4.Patient;
      const age = ageYears(pt.birthDate);
      return { id: p.id, name: patientName(pt), isSelf: p.relation === "self", relation: p.relation === "self" ? t("You") : tn(age, "Child · {n} year", "Child · {n} years") };
    });
  }
  withPatient(id: string): DataSource {
    store(PATIENT_KEY, id);
    return new DemoSource(this.provider, id);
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
  /** A 401 means the session has ended (token expired or revoked): go back to sign-in. */
  private request<T>(url: string, options?: Parameters<Client["request"]>[1]) {
    return this.client.request<T>(url, options).catch((e: { statusCode?: number }) => {
      if (e?.statusCode === 401) {
        endSession();
        window.location.replace("/");
      }
      throw e;
    });
  }
  get patientId() {
    return this.client.patient.id ?? "";
  }
  getPatient() {
    return this.client.patient.read() as Promise<fhir4.Patient>;
  }
  async listPatients() {
    // A SMART token is for one patient. Access to family members comes from the
    // provider's authorization server (a token per person), not from this app.
    const p = await this.getPatient().catch(() => undefined);
    return [{ id: this.patientId, name: patientName(p), relation: t("You"), isSelf: true }];
  }
  withPatient(): DataSource {
    return this;
  }
  async search<T extends fhir4.Resource>(type: T["resourceType"], query = "") {
    const sep = query ? "&" : "";
    const url = `${type}?patient=${encodeURIComponent(this.patientId)}${sep}${query}`;
    const result = await this.request<T[]>(url, { pageLimit: 3, flat: true });
    return (Array.isArray(result) ? result : []).filter((r) => r && r.resourceType === type);
  }
  supports(type: string) {
    if (!this.capability) {
      this.capability = this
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
    pkceMode: "required",
  });
}

export async function resumeSession(): Promise<DataSource | null> {
  const id = read(PROVIDER_KEY);
  const provider = providers.find((p) => p.id === id);
  if (!provider) return null;
  if (provider.kind === "demo") return new DemoSource(provider, read(PATIENT_KEY) ?? DEMO_PATIENT_ID);
  try {
    const client = await FHIR.oauth2.ready();
    // Without a refresh token, an expired access token means signing in again.
    const { expiresAt, tokenResponse } = client.state;
    if (expiresAt && expiresAt * 1000 <= Date.now() && !tokenResponse?.refresh_token) {
      endSession();
      return null;
    }
    return new SmartSource(provider, client);
  } catch {
    store(PROVIDER_KEY, null);
    return null;
  }
}

export function endSession() {
  store(PROVIDER_KEY, null);
  store(PATIENT_KEY, null);
  try {
    // fhirclient keeps its state under SMART_KEY and the state id.
    const key = sessionStorage.getItem("SMART_KEY");
    if (key) sessionStorage.removeItem(JSON.parse(key));
    sessionStorage.removeItem("SMART_KEY");
  } catch {
    /* ignore */
  }
}
