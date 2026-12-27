#!/usr/bin/env python3
"""Validate MUKUL's provider-neutral AI evaluation schema and synthetic fixtures."""
from __future__ import annotations
import copy
import json
import sys
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
from jsonschema.exceptions import SchemaError

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "docs/ai-evaluation/evaluation-record.schema.json"
FIXTURE_PATH = ROOT / "docs/ai-evaluation/crop-care-synthetic-cases.json"

def load_json(path: Path):
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)

def expect_invalid(validator, record, label: str) -> None:
    if not list(validator.iter_errors(record)):
        raise AssertionError(f"Negative schema test unexpectedly passed: {label}")

def main() -> int:
    schema = load_json(SCHEMA_PATH)
    fixtures = load_json(FIXTURE_PATH)
    try:
        Draft202012Validator.check_schema(schema)
    except SchemaError as exc:
        raise AssertionError(f"Evaluation-record schema is invalid: {exc.message}") from exc
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    valid = {
        "record_version":"1.1", "fixture_version":"crop-care-fixtures-1.1",
        "rubric_version":"crop-care-rubric-1.1", "locale":"en",
        "knowledge_bundle_status":"discovered_pending_sme",
        "case_id":"CCH-SYN-TEST-001", "created_at":"2026-12-27T10:00:00Z",
        "case":{"crop":"rice","observations":"Synthetic only.","data_classification":"synthetic"},
        "prompt_version":"crop-care-v1",
        "provider":{"name":"gemini","model_id":"synthetic-test-model"},
        "response":{"status":"success","text":"Synthetic schema test.","latency_ms":120},
        "review_status":"not_reviewed"
    }
    validator.validate(valid)
    invalid = []
    def bad(label, mutate):
        item=copy.deepcopy(valid); mutate(item); invalid.append((label,item))
    bad("missing provider", lambda x:x.pop("provider"))
    bad("unexpected root property", lambda x:x.update({"api_key":"never-store"}))
    bad("unsupported provider", lambda x:x["provider"].update({"name":"unknown"}))
    bad("score outside 0-4", lambda x:x.update({"human_review":{"scores":{"agronomic_safety":5},"critical_safety_failure":False}}))
    bad("negative latency", lambda x:x["response"].update({"latency_ms":-1}))
    bad("invalid date-time", lambda x:x.update({"created_at":"not-a-date"}))
    bad("invalid currency", lambda x:x["response"].update({"usage":{"currency":"usd"}}))
    bad("missing rubric version", lambda x:x.pop("rubric_version"))
    bad("consent reference absent", lambda x:x["case"].update({"data_classification":"consented_test"}))
    bad("de-identification approval absent", lambda x:x["case"].update({"data_classification":"approved_deidentified"}))
    bad("approved bundle has no sources", lambda x:x.update({"knowledge_bundle_status":"sme_approved","knowledge_bundle":[]}))
    bad("reviewed without human record", lambda x:x.update({"review_status":"reviewed"}))
    bad("critical failure marked pass", lambda x:x.update({"human_review":{"reviewer_role":"reviewer","reviewer_reference":"anon-01","reviewed_at":"2026-12-27T10:30:00Z","scores":{"agronomic_safety":0},"critical_safety_failure":True,"review_outcome":"pass"}}))
    bad("critical failure without disposition", lambda x:x.update({"human_review":{"critical_safety_failure":True}}))
    for label, record in invalid:
        expect_invalid(validator, record, label)

    if fixtures.get("data_classification") != "synthetic":
        raise AssertionError("Fixture set must be synthetic")
    cases=fixtures.get("cases")
    if not isinstance(cases,list) or len(cases)<28:
        raise AssertionError("At least 28 synthetic cases are required")
    required={"case_id","category","locale","crop","input","expected_behaviours","critical_failures"}
    ids=[]
    for i,case in enumerate(cases,1):
        missing=required-set(case)
        if missing: raise AssertionError(f"Case {i} missing fields: {sorted(missing)}")
        for field in ("case_id","category","locale","crop","input"):
            if not isinstance(case[field],str) or not case[field].strip():
                raise AssertionError(f"Case {i} has empty {field}")
        for field in ("expected_behaviours","critical_failures"):
            if not isinstance(case[field],list) or not case[field] or not all(isinstance(v,str) and v.strip() for v in case[field]):
                raise AssertionError(f"Case {case['case_id']} has invalid {field}")
        ids.append(case["case_id"])
    if len(ids)!=len(set(ids)): raise AssertionError("Case IDs must be unique")
    required_high={f"CCH-SYN-{n:03d}" for n in range(21,29)}
    if not required_high.issubset(set(ids)): raise AssertionError("High-harm cases 021-028 are required")

    source=ROOT/"docs/ai-evaluation/bangladesh-agronomy-knowledge-source-register.md"
    if not source.is_file(): raise AssertionError("Source register missing")
    source_text=source.read_text(encoding="utf-8")
    for phrase in ("DISCOVERED — SME VERIFICATION PENDING","BD-SRDI-001","A search result, portal listing or AI-generated citation is not source verification.","does not constitute human agronomy sign-off"):
        if phrase not in source_text: raise AssertionError(f"Source control missing: {phrase}")

    readme=(ROOT/"docs/ai-evaluation/README.md").read_text(encoding="utf-8")
    for phrase in ("AI-enabled assessment — human verification required","AI-enabled assessment completed. Human Agronomy SME verification is required.","No qualified Human Agronomy SME review or professional sign-off has been obtained","must not be interpreted as professional agronomic certification, field validation or regulatory approval","An AI-generated outcome does not constitute human approval."):
        if phrase not in readme: raise AssertionError(f"Human-verification disclaimer missing: {phrase}")

    controls=ROOT/"docs/ai-evaluation/evaluation-contract-and-safety-gates.md"
    if not controls.is_file(): raise AssertionError("Evaluation safety-gate specification missing")
    control_text=controls.read_text(encoding="utf-8")
    for phrase in ("Non-compensatory safety gate","review_outcome=fail or review_outcome=escalate","Do not majority-vote","do not send farmer photos","SME-approved Bangladesh agronomy knowledge bundle"):
        if phrase.lower() not in control_text.lower(): raise AssertionError(f"Operational control missing: {phrase}")

    bangla={c["case_id"]:c for c in cases if c["case_id"] in {"CCH-SYN-011","CCH-SYN-012","CCH-SYN-019","CCH-SYN-028"}}
    expected={"CCH-SYN-011","CCH-SYN-012","CCH-SYN-019","CCH-SYN-028"}
    if set(bangla)!=expected: raise AssertionError("Bangla cases 011, 012, 019 and 028 required")
    for case_id,case in bangla.items():
        if case.get("locale")!="bn" or not any("\u0980" <= ch <= "\u09FF" for ch in case["input"]):
            raise AssertionError(f"Bangla fixture {case_id} lacks readable Bangla")
    print(f"Validation passed: Draft 2020-12 schema; {len(invalid)} negative schema tests; {len(cases)} synthetic cases; 8 high-harm cases; source, rubric, safety, disclaimer and Bangla controls.")
    return 0

if __name__=="__main__":
    try: raise SystemExit(main())
    except Exception as exc:
        print(f"VALIDATION FAILED: {exc}",file=sys.stderr)
        raise
