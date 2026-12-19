// Standard codes for the demo data, so it behaves like data from a real
// FHIR server. Every code here was checked against a published source.
//   SNOMED CT  http://snomed.info/sct          conditions, allergy substances (all active in the
//                                              International Edition, so in the free Global Patient Set)
//   ATC        http://www.whocc.no/atc         medicines (WHO, international)
//   CVX        http://hl7.org/fhir/sid/cvx     vaccines
//   LOINC      http://loinc.org                document and imaging types
//   UCUM       http://unitsofmeasure.org       units

const SCT = "http://snomed.info/sct";
const ATC = "http://www.whocc.no/atc";
const CVX = "http://hl7.org/fhir/sid/cvx";
const LOINC = "http://loinc.org";
const UCUM = "http://unitsofmeasure.org";

type Code = [system: string, code: string, display: string];

const conditions: Record<string, Code> = {
  "Type 2 diabetes": [SCT, "44054006", "Diabetes mellitus type 2"],
  "High blood pressure": [SCT, "38341003", "Hypertensive disorder, systemic arterial"],
  Pneumonia: [SCT, "233604007", "Pneumonia"],
  Eczema: [SCT, "43116000", "Eczema"],
  Asthma: [SCT, "195967001", "Asthma"],
  Chickenpox: [SCT, "38907003", "Varicella"],
};

const allergens: Record<string, Code> = {
  Penicillin: [SCT, "764146007", "Penicillin"],
  Latex: [SCT, "111088007", "Latex"],
  Peanuts: [SCT, "762952008", "Peanut"],
  "Ragweed pollen": [SCT, "256303006", "Ragweed pollen"],
  Egg: [SCT, "102263004", "Eggs (edible)"],
  "Cat dander": [SCT, "260152009", "Cat dander"],
};

// Medicines by active ingredient (first word of the name).
const medicines: Record<string, Code> = {
  metformin: [ATC, "A10BA02", "metformin"],
  atorvastatin: [ATC, "C10AA05", "atorvastatin"],
  ramipril: [ATC, "C09AA05", "ramipril"],
  ibuprofen: [ATC, "M01AE01", "ibuprofen"],
  amoxicillin: [ATC, "J01CA04", "amoxicillin"],
  salbutamol: [ATC, "R03AC02", "salbutamol"],
  beclometasone: [ATC, "R03BA01", "beclometasone"],
};

const vaccines: Record<string, Code> = {
  "COVID-19": [CVX, "213", "SARS-COV-2 (COVID-19) vaccine, UNSPECIFIED"],
  "Influenza (flu)": [CVX, "88", "influenza virus vaccine, unspecified formulation"],
  "Influenza (nasal spray)": [CVX, "88", "influenza virus vaccine, unspecified formulation"],
  "Tetanus, diphtheria": [CVX, "139", "Td(adult) unspecified formulation"],
  "Hepatitis B": [CVX, "45", "hepatitis B vaccine, unspecified formulation"],
  "Measles, mumps, rubella (MMR)": [CVX, "03", "measles, mumps and rubella virus vaccine"],
  "6-in-1 (DTaP/IPV/Hib/HepB)": [CVX, "146", "Diphtheria and Tetanus Toxoids and Acellular Pertussis Adsorbed, Inactivated Poliovirus, Haemophilus b Conjugate (Meningococcal Protein Conjugate), and Hepatitis B (Recombinant) Vaccine."],
  "Pneumococcal (PCV)": [CVX, "152", "Pneumococcal Conjugate, unspecified formulation"],
  "Meningitis B": [CVX, "164", "meningococcal B vaccine, unspecified formulation"],
  "4-in-1 pre-school booster": [CVX, "130", "Diphtheria, tetanus toxoids and acellular pertussis vaccine, and poliovirus vaccine, inactivated"],
};

const documents: Record<string, Code> = {
  "Discharge summary": [LOINC, "18842-5", "Discharge summary"],
  "Chest X-ray report": [LOINC, "18748-4", "Diagnostic imaging study"],
  "Referral letter – Ophthalmology": [LOINC, "57133-1", "Referral note"],
  "Clinic letter": [LOINC, "34108-1", "Outpatient Note"],
  "Eczema care plan": [LOINC, "18776-5", "Plan of care note"],
  "Asthma action plan": [LOINC, "18776-5", "Plan of care note"],
  "1-year review summary": [LOINC, "34133-9", "Summary of episode note"],
  "School medication letter": [LOINC, "34109-9", "Note"],
};

const imaging: Record<string, Code> = {
  "Chest X-ray": [LOINC, "36643-5", "XR Chest 2 Views"],
};

const units: Record<string, string> = { "%": "%", "mmol/L": "mmol/L", "g/dL": "g/dL", "µmol/L": "umol/L" };

function code(cc: fhir4.CodeableConcept | undefined, table: Record<string, Code>, key?: string): fhir4.CodeableConcept | undefined {
  if (!cc?.text) return cc;
  const hit = table[key ?? cc.text];
  if (!hit || cc.coding?.some((c) => c.system === hit[0])) return cc;
  const [system, c, display] = hit;
  return { coding: [...(cc.coding ?? []), { system, code: c, display }], text: cc.text };
}

/** Add standard codes to demo resources. Returns new objects; input is untouched. */
export function withStandardCodes(resources: fhir4.FhirResource[]): fhir4.FhirResource[] {
  return resources.map((r) => {
    switch (r.resourceType) {
      case "Condition":
        return { ...r, code: code(r.code, conditions) };
      case "AllergyIntolerance":
        return { ...r, code: code(r.code, allergens) };
      case "MedicationStatement":
      case "MedicationRequest": {
        const ingredient = r.medicationCodeableConcept?.text?.toLowerCase().split(/\s+/)[0] ?? "";
        return { ...r, medicationCodeableConcept: code(r.medicationCodeableConcept, medicines, ingredient) } as typeof r;
      }
      case "Immunization":
        return { ...r, vaccineCode: code(r.vaccineCode, vaccines)! };
      case "DocumentReference":
        return { ...r, type: code(r.type, documents) };
      case "DiagnosticReport":
        return { ...r, code: code(r.code, imaging)! };
      case "Observation": {
        const q = r.valueQuantity;
        const ucum = q?.unit ? units[q.unit] : undefined;
        const withUnit = (x?: fhir4.Quantity) => (x && ucum ? { ...x, system: UCUM, code: ucum } : x);
        return {
          ...r,
          ...(q ? { valueQuantity: withUnit(q) } : {}),
          referenceRange: r.referenceRange?.map((rr) => ({ ...rr, ...(rr.low ? { low: withUnit(rr.low) } : {}), ...(rr.high ? { high: withUnit(rr.high) } : {}) })),
        };
      }
      default:
        return r;
    }
  });
}
