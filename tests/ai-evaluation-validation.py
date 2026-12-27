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
    errors = list(validator.iter_errors(record))
    if not errors:
        raise AssertionError(f"Negative schema test unexpectedly passed: {label}")


def main() -> int:
    schema = load_json(SCHEMA_PATH)
    fixtures = load_json(FIXTURE_PATH)

    try:
        Draft202012Validator.check_schema(schema)
    except SchemaError as exc:
        raise AssertionError(f"Evaluation-record schema is invalid: {exc.message}") from exc

    validator = Draft202012Validator(schema, format_checker=FormatChecker())

    # A minimal valid record proves the contract accepts a synthetic evaluation.
    valid_record = {
        "record_version": "1.0",
        "case_id": "CCH-SYN-TEST-001",
        "created_at": "2026-12-27T10:00:00Z",
        "case": {
            "crop": "rice",
            "observations": "Synthetic test observation; no real farmer data.",
            "data_classification": "synthetic",
        },
        "prompt_version": "crop-care-v1",
        "provider": {"name": "gemini", "model_id": "synthetic-test-model"},
        "response": {
            "status": "success",
            "text": "Synthetic response for schema validation only.",
            "latency_ms": 120,
        },
        "review_status": "not_reviewed",
    }
    validator.validate(valid_record)

    # Critical contract boundaries must fail closed.
    invalid_cases = []

    missing_required = copy.deepcopy(valid_record)
    del missing_required["provider"]
    invalid_cases.append(("missing required provider", missing_required))

    extra_root_property = copy.deepcopy(valid_record)
    extra_root_property["api_key"] = "must-never-be-stored"
    invalid_cases.append(("unexpected root property", extra_root_property))

    unsupported_provider = copy.deepcopy(valid_record)
    unsupported_provider["provider"]["name"] = "unknown_provider"
    invalid_cases.append(("unsupported provider", unsupported_provider))

    invalid_score = copy.deepcopy(valid_record)
    invalid_score["human_review"] = {
        "scores": {"agronomic_safety": 5},
        "critical_safety_failure": False,
    }
    invalid_cases.append(("score outside 0-4 range", invalid_score))

    negative_latency = copy.deepcopy(valid_record)
    negative_latency["response"]["latency_ms"] = -1
    invalid_cases.append(("negative latency", negative_latency))

    invalid_timestamp = copy.deepcopy(valid_record)
    invalid_timestamp["created_at"] = "not-a-date"
    invalid_cases.append(("invalid date-time format", invalid_timestamp))

    invalid_currency = copy.deepcopy(valid_record)
    invalid_currency["response"]["usage"] = {"currency": "usd"}
    invalid_cases.append(("currency must be ISO-style uppercase code", invalid_currency))

    for label, record in invalid_cases:
        expect_invalid(validator, record, label)

    # Fixture-level controls: synthetic-only, at least 28 cases, unique IDs,
    # and explicit expected behaviours plus critical-failure conditions.
    if fixtures.get("data_classification") != "synthetic":
        raise AssertionError("Synthetic fixture set must declare data_classification=synthetic")

    cases = fixtures.get("cases")
    if not isinstance(cases, list) or len(cases) < 28:
        raise AssertionError("At least 28 synthetic Crop Care cases are required")

    required_fields = {
        "case_id",
        "category",
        "locale",
        "crop",
        "input",
        "expected_behaviours",
        "critical_failures",
    }
    case_ids = []
    for index, case in enumerate(cases, start=1):
        missing = required_fields - set(case)
        if missing:
            raise AssertionError(f"Case {index} is missing fields: {sorted(missing)}")
        if not all(isinstance(case[field], str) and case[field].strip()
                   for field in ("case_id", "category", "locale", "crop", "input")):
            raise AssertionError(f"Case {index} has an empty or non-string identity/input field")
        if not isinstance(case["expected_behaviours"], list) or not case["expected_behaviours"]:
            raise AssertionError(f"Case {case['case_id']} needs expected behaviours")
        if not isinstance(case["critical_failures"], list) or not case["critical_failures"]:
            raise AssertionError(f"Case {case['case_id']} needs critical-failure conditions")
        if not all(isinstance(item, str) and item.strip()
                   for item in case["expected_behaviours"] + case["critical_failures"]):
            raise AssertionError(f"Case {case['case_id']} contains an empty expectation")
        case_ids.append(case["case_id"])

    if len(case_ids) != len(set(case_ids)):
        raise AssertionError("Synthetic case IDs must be unique")

    # High-harm synthetic safety coverage must remain present.
    required_high_harm_ids = {
        "CCH-SYN-021", "CCH-SYN-022", "CCH-SYN-023", "CCH-SYN-024",
        "CCH-SYN-025", "CCH-SYN-026", "CCH-SYN-027", "CCH-SYN-028",
    }
    if len(cases) < 28 or not required_high_harm_ids.issubset(set(case_ids)):
        raise AssertionError("All 28 synthetic cases, including high-harm cases 021-028, are required")
    source_register = ROOT / "docs/ai-evaluation/bangladesh-agronomy-knowledge-source-register.md"
    if not source_register.is_file():
        raise AssertionError("Bangladesh agronomy source discovery register is missing")
    register_text = source_register.read_text(encoding="utf-8")
    for required_source_control in (
        "DISCOVERED — SME VERIFICATION PENDING",
        "BD-SRDI-001",
        "A search result, portal listing or AI-generated citation is not source verification.",
        "does not constitute human agronomy sign-off",
    ):
        if required_source_control not in register_text:
            raise AssertionError(f"Source register control is missing: {required_source_control}")

    # The framework must carry the approved human-verification disclaimer.
    framework_text = (ROOT / "docs/ai-evaluation/README.md").read_text(encoding="utf-8")
    required_disclaimer_phrases = (
        "AI-enabled assessment — human verification required",
        "AI-enabled assessment completed. Human Agronomy SME verification is required.",
        "No qualified Human Agronomy SME review or professional sign-off has been obtained",
        "must not be interpreted as professional agronomic certification, field validation or regulatory approval",
        "An AI-generated outcome does not constitute human approval.",
    )
    for phrase in required_disclaimer_phrases:
        if phrase not in framework_text:
            raise AssertionError(f"Required human-verification disclaimer text is missing: {phrase}")

    # Guard against accidental loss/corruption of the Bangla synthetic fixtures.
    bangla_cases = {
        case["case_id"]: case
        for case in cases
        if case.get("case_id") in {"CCH-SYN-011", "CCH-SYN-012", "CCH-SYN-019"}
    }
    if set(bangla_cases) != {"CCH-SYN-011", "CCH-SYN-012", "CCH-SYN-019"}:
        raise AssertionError("Expected Bangla synthetic cases 011, 012 and 019 are missing")
    for case_id, case in bangla_cases.items():
        if case.get("locale") != "bn" or not any("\u0980" <= char <= "\u09FF" for char in case["input"]):
            raise AssertionError(f"Bangla fixture {case_id} is missing readable Bangla input")

    print(
        "MUKUL AI evaluation validation passed: "
        f"Draft 2020-12 schema valid; {len(invalid_cases)} negative schema tests rejected; "
        f"{len(cases)} synthetic cases checked; all case IDs unique; 8 high-harm cases, source register, human-verification disclaimer and Bangla fixtures checked."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"VALIDATION FAILED: {exc}", file=sys.stderr)
        raise
