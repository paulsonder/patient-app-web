// Synthetic demo patient. No real person. Dates are relative to today so the
// demo always has an upcoming appointment and recent results.

export const DEMO_PATIENT_ID = "demo-john-doe";
const subject = { reference: `Patient/${DEMO_PATIENT_ID}` };
const patient = subject;

const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number, time = "09:00:00") =>
  new Date(Date.now() + offsetDays * day).toISOString().slice(0, 10) + `T${time}Z`;
const date = (offsetDays: number) => iso(offsetDays).slice(0, 10);

const loinc = (code: string, display: string) => ({
  coding: [{ system: "http://loinc.org", code, display }],
  text: display,
});
const flag = (code: "H" | "L" | "N") => [
  {
    coding: [
      {
        system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
        code,
        display: { H: "High", L: "Low", N: "Normal" }[code],
      },
    ],
  },
];
const performer = [{ display: "Acme District Hospital Lab" }];
const lab = { coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }] };

let n = 0;
function obs(code: string, name: string, value: number, unit: string, low: number | null, high: number | null, at: number, f: "H" | "L" | "N"): fhir4.Observation {
  return {
    resourceType: "Observation",
    id: `obs-${++n}`,
    status: "final",
    category: [lab],
    code: loinc(code, name),
    subject,
    effectiveDateTime: iso(at),
    issued: iso(at, "15:00:00"),
    valueQuantity: { value, unit },
    interpretation: flag(f),
    referenceRange: [{ ...(low !== null ? { low: { value: low, unit } } : {}), ...(high !== null ? { high: { value: high, unit } } : {}) }],
    performer,
  };
}

export const demoResources: fhir4.FhirResource[] = [
  {
    resourceType: "Patient",
    id: DEMO_PATIENT_ID,
    name: [{ given: ["John"], family: "Doe", text: "John Doe" }],
    gender: "male",
    birthDate: "1979-04-02",
    managingOrganization: { display: "Acme District Hospital" },
  },
  // Allergies
  ...([
    ["Penicillin", "medication", "high", "confirmed", "Anaphylaxis"],
    ["Latex", "environment", "low", "confirmed", "Skin rash"],
    ["Peanuts", "food", "low", "unconfirmed", "Hives, swelling"],
    ["Ragweed pollen", "environment", "low", "confirmed", "Sneezing, itchy eyes"],
  ] as const).map(([name, cat, crit, ver, reaction], i): fhir4.AllergyIntolerance => ({
    resourceType: "AllergyIntolerance",
    id: `allergy-${i}`,
    patient,
    code: { text: name },
    category: [cat],
    criticality: crit,
    clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical", code: "active" }] },
    verificationStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification", code: ver }] },
    reaction: [{ manifestation: [{ text: reaction }] }],
    recordedDate: date(-900 + i * 30),
  })),
  // Conditions
  ...([
    ["Type 2 diabetes", "active", "2024-03-14", undefined],
    ["High blood pressure", "active", "2021-06-01", undefined],
    ["Pneumonia", "resolved", "2023-11-02", "2024-01-10"],
  ] as const).map(([name, status, onset, abatement], i): fhir4.Condition => ({
    resourceType: "Condition",
    id: `condition-${i}`,
    subject,
    code: { text: name },
    clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: status }] },
    onsetDateTime: onset,
    ...(abatement ? { abatementDateTime: abatement } : {}),
    recorder: { display: "Dr. John Cooper Clarke" },
  })),
  // Medication statements (what the patient takes)
  ...([
    ["Metformin 500 mg", "1 tablet twice a day with food", "active", "Type 2 diabetes", -620, null, null, "Swallow whole with water."],
    ["Atorvastatin 20 mg", "1 tablet at night", "active", "High cholesterol", -400, null, null, null],
    ["Ramipril 5 mg", "1 tablet in the morning", "active", "High blood pressure", -1200, null, null, "You may feel dizzy when you first start taking it."],
    ["Ibuprofen 400 mg", "1 tablet up to three times a day when needed", "stopped", "Back pain", -150, -40, "Stomach upset", null],
  ] as const).map(([name, how, status, reason, start, end, stopReason, note], i): fhir4.MedicationStatement => ({
    resourceType: "MedicationStatement",
    id: `medstatement-${i}`,
    subject,
    status,
    medicationCodeableConcept: { text: name },
    dosage: [{ text: how, route: { text: "By mouth" }, ...(name.startsWith("Ibuprofen") ? { asNeededBoolean: true } : {}) }],
    effectivePeriod: { start: date(start), ...(end !== null ? { end: date(end) } : {}) },
    reasonCode: [{ text: reason }],
    ...(stopReason ? { statusReason: [{ text: stopReason }] } : {}),
    ...(note ? { note: [{ text: note }] } : {}),
    informationSource: { display: "Dr. John Cooper Clarke" },
  })),
  // Prescriptions
  ...([
    ["Metformin 500 mg tablets", "1 tablet twice a day with food", "active", 5, 56, -30, "Type 2 diabetes"],
    ["Atorvastatin 20 mg tablets", "1 tablet at night", "active", 6, 28, -30, "Cholesterol"],
    ["Amoxicillin 500 mg capsules", "1 capsule three times a day for 7 days", "completed", 0, 21, -320, "Chest infection"],
  ] as const).map(([name, how, status, repeats, qty, at, reason], i): fhir4.MedicationRequest => ({
    resourceType: "MedicationRequest",
    id: `medrequest-${i}`,
    subject,
    status,
    intent: "order",
    medicationCodeableConcept: { text: name },
    dosageInstruction: [{ text: how }],
    authoredOn: date(at),
    requester: { display: "Dr. John Cooper Clarke" },
    reasonCode: [{ text: reason }],
    dispenseRequest: {
      numberOfRepeatsAllowed: repeats,
      quantity: name.includes("capsule")
        ? { value: qty, unit: "capsules", system: "http://unitsofmeasure.org", code: "{capsule}" }
        : { value: qty, unit: "tablets", system: "http://unitsofmeasure.org", code: "{tablet}" },
      validityPeriod: { start: date(at), end: date(at + 180) },
    },
  })),
  // Lab results — HbA1c history for the trend chart, plus a recent panel
  obs("4548-4", "HbA1c", 6.1, "%", 4.0, 5.6, -460, "H"),
  obs("4548-4", "HbA1c", 6.4, "%", 4.0, 5.6, -340, "H"),
  obs("4548-4", "HbA1c", 6.6, "%", 4.0, 5.6, -220, "H"),
  obs("4548-4", "HbA1c", 6.9, "%", 4.0, 5.6, -110, "H"),
  obs("4548-4", "HbA1c", 7.2, "%", 4.0, 5.6, -10, "H"),
  obs("1558-6", "Glucose, fasting", 6.8, "mmol/L", 3.9, 5.5, -10, "H"),
  obs("2093-3", "Cholesterol, total", 4.6, "mmol/L", null, 5.0, -10, "N"),
  obs("2085-9", "HDL cholesterol", 1.3, "mmol/L", 1.0, null, -10, "N"),
  obs("718-7", "Haemoglobin", 13.9, "g/dL", 13.0, 17.0, -110, "N"),
  obs("2160-0", "Creatinine", 82, "µmol/L", 60, 110, -110, "N"),
  // Immunizations
  ...([
    ["COVID-19", -80, "Dose 3", "FK8891"],
    ["Influenza (flu)", -60, "Annual dose", "FL-17"],
    ["Tetanus, diphtheria", -2700, "Booster", undefined],
    ["Hepatitis B", -4000, "Dose 3 of 3", undefined],
  ] as const).map(([name, at, dose, lot], i): fhir4.Immunization => ({
    resourceType: "Immunization",
    id: `imm-${i}`,
    patient,
    status: "completed",
    vaccineCode: { text: name },
    occurrenceDateTime: iso(at),
    ...(lot ? { lotNumber: lot } : {}),
    protocolApplied: [{ doseNumberString: dose }],
    location: { display: i === 1 ? "Riverside Health Centre" : "Acme District Hospital" },
  })),
  // Appointments
  {
    resourceType: "Appointment",
    id: "appt-1",
    status: "booked",
    start: iso(3, "09:00:00"),
    end: iso(3, "09:30:00"),
    serviceType: [{ text: "General medicine" }],
    patientInstruction: "Bring your medication list.",
    participant: [
      { actor: { ...subject, display: "John Doe" }, status: "accepted" },
      { actor: { display: "Dr. John Cooper Clarke" }, status: "accepted" },
      { actor: { display: "Acme District Hospital, Outpatients" }, status: "accepted" },
    ],
  },
  {
    resourceType: "Appointment",
    id: "appt-2",
    status: "booked",
    start: iso(21, "14:00:00"),
    end: iso(21, "15:30:00"),
    description: "Diabetes education group",
    participant: [
      { actor: { ...subject, display: "John Doe" }, status: "accepted" },
      { actor: { display: "Riverside Health Centre, Room 2" }, status: "accepted" },
    ],
  },
  {
    resourceType: "Appointment",
    id: "appt-3",
    status: "fulfilled",
    start: iso(-10, "10:00:00"),
    end: iso(-10, "10:20:00"),
    serviceType: [{ text: "General medicine" }],
    participant: [
      { actor: { ...subject, display: "John Doe" }, status: "accepted" },
      { actor: { display: "Dr. John Cooper Clarke" }, status: "accepted" },
    ],
  },
  // Referrals
  {
    resourceType: "ServiceRequest",
    id: "ref-1",
    status: "active",
    intent: "order",
    subject,
    code: { text: "Diabetic eye screening" },
    authoredOn: date(-10),
    requester: { display: "Dr. John Cooper Clarke" },
    performer: [{ display: "Regional Eye Clinic" }],
    category: [{ text: "Referral" }],
  },
  {
    resourceType: "ServiceRequest",
    id: "ref-2",
    status: "completed",
    intent: "order",
    subject,
    code: { text: "Dietitian" },
    authoredOn: date(-270),
    performer: [{ display: "Riverside Health Centre" }],
    category: [{ text: "Referral" }],
  },
  // Imaging report
  {
    resourceType: "DiagnosticReport",
    id: "img-1",
    status: "final",
    category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0074", code: "RAD" }], text: "Imaging" }],
    code: { text: "Chest X-ray" },
    subject,
    effectiveDateTime: iso(-310),
    performer: [{ display: "Dr. A. Mensah, Radiologist" }],
    conclusion: "Normal chest X-ray. The lungs are clear and heart size is normal.",
  },
  // Documents
  ...([
    ["Discharge summary", -8],
    ["Chest X-ray report", -310],
    ["Referral letter – Ophthalmology", -10],
    ["Clinic letter", -330],
  ] as const).map(([title, at], i): fhir4.DocumentReference => ({
    resourceType: "DocumentReference",
    id: `doc-${i}`,
    status: "current",
    subject,
    type: { text: title },
    date: iso(at),
    author: [{ display: "Acme District Hospital" }],
    content: [{ attachment: { contentType: "application/pdf", title } }],
  })),
];
