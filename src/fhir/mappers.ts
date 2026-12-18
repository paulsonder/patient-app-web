// Turn FHIR R4 resources into small view models. Every mapper must cope with
// missing fields: servers vary a lot in what they fill in.
import { localeTag, t, tn } from "../i18n";
import { formatLimit, formatResult } from "./numbers";

export type Tone = "error" | "warning" | "success" | "neutral" | "info";

export const text = (cc?: fhir4.CodeableConcept): string =>
  cc?.text || cc?.coding?.find((c) => c.display)?.display || cc?.coding?.[0]?.code || t("Unnamed");

const code = (cc?: fhir4.CodeableConcept) => cc?.coding?.[0]?.code;

export function formatDate(value?: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(localeTag(), opts);
}
export function formatTime(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });
}
export function relativeDays(value?: string): string {
  if (!value) return "";
  const days = Math.round((new Date(value).getTime() - Date.now()) / 86400000);
  if (days === 0) return t("Today");
  if (days === 1) return t("Tomorrow");
  if (days > 1 && days < 14) return tn(days, "In {n} days", "In {n} days");
  if (days >= 14) return tn(Math.round(days / 7), "In {n} weeks", "In {n} weeks");
  return formatDate(value);
}

export function patientName(p?: fhir4.Patient): string {
  const n = p?.name?.[0];
  if (!n) return t("Patient");
  return n.text || [n.given?.join(" "), n.family].filter(Boolean).join(" ") || t("Patient");
}
export function ageYears(birthDate?: string): number {
  if (!birthDate) return 0;
  const b = new Date(birthDate), now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return Math.max(0, a);
}
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");

// ---------- allergies ----------
export interface AllergyVM { id: string; name: string; reaction: string; risk: string; tone: Tone; category: string; unconfirmed: boolean; }
export function toAllergy(a: fhir4.AllergyIntolerance): AllergyVM {
  const high = a.criticality === "high";
  return {
    id: a.id ?? text(a.code),
    name: text(a.code),
    reaction: a.reaction?.[0]?.manifestation?.map((m) => text(m)).join(", ") ?? "",
    risk: t(high ? "High risk" : a.criticality === "low" ? "Low risk" : "Risk not recorded"),
    tone: high ? "error" : "neutral",
    category: a.category?.[0] ? t(a.category[0][0]!.toUpperCase() + a.category[0].slice(1)) : "",
    unconfirmed: code(a.verificationStatus) === "unconfirmed",
  };
}

// ---------- conditions ----------
export interface ConditionVM { id: string; name: string; active: boolean; when: string; recorder: string; }
export function toCondition(c: fhir4.Condition): ConditionVM {
  const status = code(c.clinicalStatus);
  const active = !status || ["active", "recurrence", "relapse"].includes(status);
  const onset = c.onsetDateTime ? formatDate(c.onsetDateTime, { month: "long", year: "numeric" }) : "";
  const end = c.abatementDateTime ? formatDate(c.abatementDateTime, { month: "long", year: "numeric" }) : "";
  return {
    id: c.id ?? text(c.code),
    name: text(c.code),
    active,
    when: active ? (onset ? t("Since {date}", { date: onset }) : "") : [onset, end].filter(Boolean).join(" – "),
    recorder: c.recorder?.display ? t("Recorded by {name}", { name: c.recorder.display }) : "",
  };
}

// ---------- medications ----------
export interface MedicationVM { id: string; name: string; how: string; active: boolean; }
export interface MedicationDetailVM extends MedicationVM {
  status: string; reason: string; started: string; stopped: string; stopReason: string; recordedBy: string; note: string; route: string; asNeeded: boolean;
}
export const MED_STATUS: Record<string, string> = { active: "Taking now", intended: "Planned", completed: "Finished", stopped: "Stopped", "on-hold": "Paused", "not-taken": "Not taken", unknown: "Status unknown", "entered-in-error": "Recorded in error" };
export function toMedicationStatement(m: fhir4.MedicationStatement): MedicationDetailVM {
  const d = m.dosage?.[0];
  const start = m.effectivePeriod?.start ?? m.effectiveDateTime;
  return {
    id: m.id ?? "",
    name: m.medicationCodeableConcept ? text(m.medicationCodeableConcept) : m.medicationReference?.display ?? t("Medicine"),
    how: d?.text ?? d?.patientInstruction ?? "",
    active: m.status === "active" || m.status === "intended",
    status: MED_STATUS[m.status] ? t(MED_STATUS[m.status]!) : m.status,
    reason: m.reasonCode?.map((r) => text(r)).join(", ") ?? "",
    started: start ? formatDate(start) : "",
    stopped: m.effectivePeriod?.end ? formatDate(m.effectivePeriod.end) : "",
    stopReason: m.statusReason?.map((r) => text(r)).join(", ") ?? "",
    recordedBy: m.informationSource?.display ?? "",
    note: m.note?.map((n) => n.text).filter(Boolean).join(" ") ?? "",
    route: d?.route ? text(d.route) : "",
    asNeeded: d?.asNeededBoolean === true || !!d?.asNeededCodeableConcept,
  };
}
/** Loose match between a medicine someone takes and its prescription, by the drug's first word. */
export const sameDrug = (a: string, b: string) => a.toLowerCase().split(/\s+/)[0] === b.toLowerCase().split(/\s+/)[0];
export interface PrescriptionVM extends MedicationVM { repeats: string; validUntil: string; prescriber: string; date: string; reason: string; quantity: string; }
export function toPrescription(m: fhir4.MedicationRequest): PrescriptionVM {
  const d = m.dispenseRequest;
  return {
    id: m.id ?? "",
    name: m.medicationCodeableConcept ? text(m.medicationCodeableConcept) : m.medicationReference?.display ?? t("Medicine"),
    how: m.dosageInstruction?.[0]?.text ?? "",
    active: m.status === "active" || m.status === "on-hold",
    repeats: d?.numberOfRepeatsAllowed != null ? t("{n} repeats allowed", { n: d.numberOfRepeatsAllowed }) : "",
    validUntil: d?.validityPeriod?.end ? formatDate(d.validityPeriod.end) : "",
    prescriber: m.requester?.display ?? "",
    date: formatDate(m.authoredOn),
    reason: m.reasonCode?.map((r) => text(r)).join(", ") ?? "",
    quantity: d?.quantity?.value != null ? `${d.quantity.value} ${d.quantity.unit ?? ""}`.trim() : "",
  };
}

// ---------- lab results ----------
export interface ResultVM {
  id: string; name: string; code: string;
  /** Exact value from the server (for flags and charts); `valueText` is it rounded for reading. */
  value: number | null; valueText: string; display: string; unit: string;
  date: string; rawDate: string; flag: string; flagCode: "H" | "L" | "A" | "N" | ""; tone: Tone; range: string; low?: number; high?: number; lab: string;
}
export function toResult(o: fhir4.Observation): ResultVM {
  const q = o.valueQuantity;
  const v = q?.value ?? null;
  const unit = q?.unit ?? q?.code ?? "";
  const rr = o.referenceRange?.[0];
  const low = rr?.low?.value;
  const high = rr?.high?.value;
  let interp = code(o.interpretation?.[0]);
  if (!interp && v !== null) interp = high !== undefined && v > high ? "H" : low !== undefined && v < low ? "L" : low !== undefined || high !== undefined ? "N" : undefined;
  const flagged = interp === "H" || interp === "HH" || interp === "L" || interp === "LL" || interp === "A";
  const flagCode = interp === "H" || interp === "HH" ? "H" : interp === "L" || interp === "LL" ? "L" : interp === "A" ? "A" : interp === "N" ? "N" : "";
  const lim = (x: number) => formatLimit(x);
  const range = rr?.text ?? (low !== undefined && high !== undefined ? `${lim(low)}–${lim(high)} ${unit}` : high !== undefined ? `< ${lim(high)} ${unit}` : low !== undefined ? `> ${lim(low)} ${unit}` : "");
  const valueText = v !== null ? formatResult(v, low, high) : "";
  return {
    id: o.id ?? "",
    name: text(o.code),
    code: o.code?.coding?.[0]?.code ?? text(o.code),
    value: v,
    valueText,
    display: v !== null ? `${valueText} ${unit}`.trim() : o.valueString ?? (o.valueCodeableConcept ? text(o.valueCodeableConcept) : "—"),
    unit,
    date: formatDate(o.effectiveDateTime ?? o.issued),
    rawDate: o.effectiveDateTime ?? o.issued ?? "",
    flagCode,
    flag: flagCode ? t(({ H: "High", L: "Low", A: "Abnormal", N: "Normal" } as const)[flagCode]) : "",
    tone: flagged ? "error" : interp === "N" ? "success" : "neutral",
    range,
    low,
    high,
    lab: o.performer?.[0]?.display ?? "",
  };
}
export const isLab = (o: fhir4.Observation) =>
  !o.category || o.category.some((c) => c.coding?.some((x) => x.code === "laboratory"));

// ---------- immunizations ----------
export interface ImmunizationVM { id: string; name: string; date: string; dose: string; lot: string; place: string; }
export function toImmunization(i: fhir4.Immunization): ImmunizationVM {
  const p = i.protocolApplied?.[0];
  const dose = p?.doseNumberString ?? (p?.doseNumberPositiveInt ? (p.seriesDosesPositiveInt ? t("Dose {n} of {m}", { n: p.doseNumberPositiveInt, m: p.seriesDosesPositiveInt }) : t("Dose {n}", { n: p.doseNumberPositiveInt })) : "");
  return { id: i.id ?? "", name: text(i.vaccineCode), date: formatDate(i.occurrenceDateTime), dose, lot: i.lotNumber ? t("Lot {lot}", { lot: i.lotNumber }) : "", place: i.location?.display ?? "" };
}

// ---------- appointments ----------
export interface AppointmentVM { id: string; title: string; when: string; start: string; relative: string; who: string; where: string; instruction: string; upcoming: boolean; status: string; }
export function toAppointment(a: fhir4.Appointment): AppointmentVM {
  const actors = (a.participant ?? []).map((p) => p.actor).filter((x): x is fhir4.Reference => !!x && !x.reference?.startsWith("Patient/"));
  const where = actors.find((x) => x.reference?.startsWith("Location/") || /hospital|clinic|centre|center|room/i.test(x.display ?? ""))?.display ?? "";
  const who = actors.find((x) => x.display && x.display !== where)?.display ?? "";
  const start = a.start ?? "";
  const timeRange = [formatTime(a.start), formatTime(a.end)].filter(Boolean).join("–");
  return {
    id: a.id ?? start,
    title: a.description ?? (a.serviceType?.[0] ? text(a.serviceType[0]) : t("Appointment")),
    when: `${formatDate(start, { weekday: "short", day: "numeric", month: "short" })}${timeRange ? ` · ${timeRange}` : ""}`,
    start,
    relative: relativeDays(start),
    who,
    where,
    instruction: a.patientInstruction ?? "",
    upcoming: !!start && new Date(start).getTime() > Date.now() && !["cancelled", "noshow", "entered-in-error", "fulfilled"].includes(a.status),
    status: a.status === "fulfilled" ? t("Attended") : a.status === "cancelled" ? t("Cancelled") : a.status === "noshow" ? t("Missed") : a.status,
  };
}

// ---------- referrals ----------
export interface ReferralVM { id: string; name: string; to: string; from: string; date: string; open: boolean; status: string; }
export function toReferral(s: fhir4.ServiceRequest): ReferralVM {
  const open = ["active", "draft", "on-hold"].includes(s.status);
  return {
    id: s.id ?? "",
    name: text(s.code),
    to: s.performer?.[0]?.display ?? "",
    from: s.requester?.display ?? "",
    date: formatDate(s.authoredOn),
    open,
    status: open ? t("Waiting") : s.status === "completed" ? t("Completed") : s.status === "revoked" ? t("Withdrawn") : s.status,
  };
}

// ---------- documents & imaging ----------
/** Only https links are opened, so a server can't send a javascript: or data: address. */
export function safeLink(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}
export interface DocumentVM { id: string; title: string; date: string; rawDate: string; author: string; contentType: string; url?: string; }
export function toDocument(d: fhir4.DocumentReference): DocumentVM {
  const att = d.content?.[0]?.attachment;
  return {
    id: d.id ?? "",
    title: d.description ?? att?.title ?? (d.type ? text(d.type) : t("Document")),
    date: formatDate(d.date),
    rawDate: d.date ?? "",
    author: d.author?.[0]?.display ?? "",
    contentType: att?.contentType === "application/pdf" ? "PDF" : att?.contentType?.split("/")[1]?.toUpperCase() ?? "",
    url: safeLink(att?.url),
  };
}
export interface ImagingVM { id: string; name: string; date: string; conclusion: string; reporter: string; final: boolean; }
export function toImaging(r: fhir4.DiagnosticReport): ImagingVM {
  return { id: r.id ?? "", name: text(r.code), date: formatDate(r.effectiveDateTime ?? r.issued), conclusion: r.conclusion ?? "", reporter: r.performer?.[0]?.display ?? "", final: r.status === "final" || r.status === "amended" };
}
export const isImaging = (r: fhir4.DiagnosticReport) =>
  !!r.category?.some((c) => c.coding?.some((x) => ["RAD", "IMG", "CT", "MR", "US", "XR"].includes(x.code ?? "")) || /imaging|radiology/i.test(c.text ?? ""));

export const byDateDesc = <T extends { rawDate?: string }>(a: T, b: T) => (b.rawDate ?? "").localeCompare(a.rawDate ?? "");
