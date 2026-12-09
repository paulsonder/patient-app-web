"""Validate the exported demo Bundles against the FHIR R4 (4.0.1) data model.

Uses fhir.resources 6.1.0, whose models are generated from the official R4
StructureDefinitions (types, cardinality, required elements, value sets that are
enums). On top of that it checks things the data model can't:
  * every reference points to a resource in the same Bundle
  * clinical concepts carry a standard code (SNOMED CT, ATC, CVX, LOINC)
  * quantities use UCUM units
  * codes in elements with a required value set binding (statuses etc.)
  * Appointment invariant app-2 (start and end both present, or neither)

Usage:  pip install -r scripts/requirements-fhir.txt
        python3 scripts/validate_fhir.py fhir/demo
Exit code 1 if anything fails. The official HL7 validator runs in CI
(.github/workflows/fhir.yml), where it can download the FHIR packages.
"""
import json
import sys
from pathlib import Path

from fhir.resources import __fhir_version__
from fhir.resources.bundle import Bundle
from pydantic import ValidationError

CODED = {
    "Condition": ("code", {"http://snomed.info/sct"}),
    "AllergyIntolerance": ("code", {"http://snomed.info/sct"}),
    "MedicationStatement": ("medicationCodeableConcept", {"http://www.whocc.no/atc", "http://snomed.info/sct"}),
    "MedicationRequest": ("medicationCodeableConcept", {"http://www.whocc.no/atc", "http://snomed.info/sct"}),
    "Immunization": ("vaccineCode", {"http://hl7.org/fhir/sid/cvx", "http://snomed.info/sct"}),
    "Observation": ("code", {"http://loinc.org"}),
    "DiagnosticReport": ("code", {"http://loinc.org"}),
    "DocumentReference": ("type", {"http://loinc.org"}),
}
# Elements with a "required" value set binding in FHIR R4 (the data model doesn't enforce these).
REQUIRED_CODES = {
    "Patient": {"gender": {"male", "female", "other", "unknown"}},
    "Appointment": {"status": {"proposed", "pending", "booked", "arrived", "fulfilled", "cancelled", "noshow", "entered-in-error", "checked-in", "waitlist"}},
    "AllergyIntolerance": {
        "criticality": {"low", "high", "unable-to-assess"},
        "category[]": {"food", "medication", "environment", "biologic"},
        "clinicalStatus.coding[].code": {"active", "inactive", "resolved"},
        "verificationStatus.coding[].code": {"unconfirmed", "confirmed", "refuted", "entered-in-error"},
    },
    "Condition": {"clinicalStatus.coding[].code": {"active", "recurrence", "relapse", "inactive", "remission", "resolved"}},
    "MedicationStatement": {"status": {"active", "completed", "entered-in-error", "intended", "stopped", "on-hold", "unknown", "not-taken"}},
    "MedicationRequest": {
        "status": {"active", "on-hold", "cancelled", "completed", "entered-in-error", "stopped", "draft", "unknown"},
        "intent": {"proposal", "plan", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"},
    },
    "Immunization": {"status": {"completed", "entered-in-error", "not-done"}},
    "Observation": {"status": {"registered", "preliminary", "final", "amended", "corrected", "cancelled", "entered-in-error", "unknown"}},
    "DiagnosticReport": {"status": {"registered", "partial", "preliminary", "final", "amended", "corrected", "appended", "cancelled", "entered-in-error", "unknown"}},
    "DocumentReference": {"status": {"current", "superseded", "entered-in-error"}},
    "ServiceRequest": {
        "status": {"draft", "active", "on-hold", "revoked", "completed", "entered-in-error", "unknown"},
        "intent": {"proposal", "plan", "directive", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"},
    },
}


def values_at(r, path):
    """Values at a simple path like 'status', 'category[]' or 'clinicalStatus.coding[].code'."""
    nodes = [r]
    for part in path.split("."):
        many = part.endswith("[]")
        key = part[:-2] if many else part
        nxt = []
        for n in nodes:
            v = n.get(key) if isinstance(n, dict) else None
            if v is None:
                continue
            nxt.extend(v if isinstance(v, list) else [v])
        nodes = nxt
    return nodes


# Products that have no single standard code (e.g. a generic emollient) are allowed text-only.
TEXT_ONLY_OK = {"Emollient cream", "Emollient cream 500 g"}


def walk_refs(node, path=""):
    if isinstance(node, dict):
        ref = node.get("reference")
        if isinstance(ref, str):
            yield path, ref
        for k, v in node.items():
            yield from walk_refs(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_refs(v, f"{path}[{i}]")


def walk_quantities(node, path=""):
    if isinstance(node, dict):
        if "value" in node and "unit" in node and isinstance(node.get("value"), (int, float)):
            yield path, node
        for k, v in node.items():
            yield from walk_quantities(v, f"{path}.{k}" if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_quantities(v, f"{path}[{i}]")


def check(file: Path) -> list[str]:
    errors: list[str] = []
    raw = json.loads(file.read_text())
    try:
        Bundle.parse_obj(raw)
    except ValidationError as e:
        for err in e.errors():
            errors.append(f"model: {'.'.join(str(x) for x in err['loc'])}: {err['msg']}")
    present = {f"{e['resource']['resourceType']}/{e['resource']['id']}" for e in raw.get("entry", [])}
    for e in raw.get("entry", []):
        r = e["resource"]
        rid = f"{r['resourceType']}/{r.get('id')}"
        for path, ref in walk_refs(r):
            if not ref.startswith("#") and ref not in present:
                errors.append(f"{rid}: {path} -> {ref} is not in this Bundle")
        rule = CODED.get(r["resourceType"])
        if rule:
            field, systems = rule
            cc = r.get(field) or {}
            if cc.get("text") not in TEXT_ONLY_OK and not any(c.get("system") in systems and c.get("code") for c in cc.get("coding", [])):
                errors.append(f"{rid}: {field} '{cc.get('text')}' has no {' / '.join(sorted(systems))} code")
        for path, q in walk_quantities(r):
            if q.get("system") != "http://unitsofmeasure.org" or not q.get("code"):
                errors.append(f"{rid}: {path} unit '{q.get('unit')}' is not coded in UCUM")
        for path, allowed in REQUIRED_CODES.get(r["resourceType"], {}).items():
            for v in values_at(r, path):
                if v not in allowed:
                    errors.append(f"{rid}: {path} '{v}' is not an allowed FHIR R4 code")
        if r["resourceType"] == "Appointment" and (("start" in r) != ("end" in r)):
            errors.append(f"{rid}: app-2 start and end must both be present or both absent")
    return errors


def main(folder: str) -> int:
    files = sorted(Path(folder).glob("*.json"))
    if not files:
        print(f"No JSON files in {folder}")
        return 1
    print(f"Validating against FHIR {__fhir_version__} (fhir.resources)")
    failed = 0
    for f in files:
        errs = check(f)
        n = len(json.loads(f.read_text()).get("entry", []))
        if errs:
            failed += 1
            print(f"FAIL {f.name} ({n} resources)")
            for e in errs:
                print(f"   - {e}")
        else:
            print(f"ok   {f.name} ({n} resources)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "fhir/demo"))
