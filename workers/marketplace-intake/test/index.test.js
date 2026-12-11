import test from "node:test";
import assert from "node:assert/strict";
import worker, { validate } from "../src/index.js";

const buyer = {
  kind: "buyer", name: "QA Buyer", mobile: "01712345678",
  product: "Rice", quantity: 5, unit: "Metric tonnes", district: "Dhaka"
};

test("accepts valid buyer intake", () => {
  const result = validate(buyer);
  assert.equal(result.ok, true);
  assert.equal(result.value.kind, "buyer");
  assert.equal(result.value.mobile, "01712345678");
});

test("accepts Bangladesh mobile in +880 format and normalizes spaces", () => {
  const result = validate({ ...buyer, mobile: "+880 1712345678" });
  assert.equal(result.ok, true);
  assert.equal(result.value.mobile, "01712345678");
});

test("rejects invalid mobile number", () => {
  assert.equal(validate({ ...buyer, mobile: "01212345678" }).ok, false);
});

test("requires price and product details for seller intake", () => {
  const seller = { ...buyer, kind: "seller" };
  assert.match(validate(seller).message, /asking price and product details/);
  assert.equal(validate({ ...seller, priceBdt: 1200, details: "Fresh paddy" }).ok, true);
});

test("rejects invalid quantity and invalid date format", () => {
  assert.equal(validate({ ...buyer, quantity: 0 }).ok, false);
  assert.equal(validate({ ...buyer, requiredBy: "10-12-2026" }).ok, false);
});

test("removes control characters and enforces text limits", () => {
  const result = validate({ ...buyer, name: "QA\u0000 Buyer" + "x".repeat(100) });
  assert.equal(result.ok, true);
  assert.equal(result.value.name.includes("\u0000"), false);
  assert.equal(result.value.name.length, 80);
});

test("health reports missing staging bindings without exposing secret values", async () => {
  const response = await worker.fetch(new Request("https://staging.invalid/health"), {});
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.deepEqual(body.missing, ["allowedOrigins", "databaseBinding", "rateLimitBinding", "rateLimitSalt"]);
  assert.equal(JSON.stringify(body).includes("test-only-secret"), false);
});

test("health does not grant CORS access to an unapproved origin", async () => {
  const env = {
    ALLOWED_ORIGINS: "https://mukul-agri-staging.pages.dev",
    DB: {}, RATE_LIMIT: {}, RATE_LIMIT_SALT: "test-only-secret"
  };
  const response = await worker.fetch(new Request("https://staging.invalid/health", {
    headers: { Origin: "https://evil.invalid" }
  }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("health grants CORS only to an approved origin", async () => {
  const origin = "https://mukul-agri-staging.pages.dev";
  const env = {
    ALLOWED_ORIGINS: origin,
    DB: {}, RATE_LIMIT: {}, RATE_LIMIT_SALT: "test-only-secret"
  };
  const response = await worker.fetch(new Request("https://staging.invalid/health", {
    headers: { Origin: origin }
  }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});

test("health confirms configured bindings without returning secret values", async () => {
  const env = {
    ALLOWED_ORIGINS: "https://mukul-agri-staging.pages.dev",
    DB: {},
    RATE_LIMIT: {},
    RATE_LIMIT_SALT: "test-only-secret"
  };
  const response = await worker.fetch(new Request("https://staging.invalid/health"), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.missing, []);
  assert.equal(body.configuration.rateLimitSalt, true);
  assert.equal(JSON.stringify(body).includes("test-only-secret"), false);
});

test("rejects unapproved browser origins", async () => {
  const env = {
    ALLOWED_ORIGINS: "https://staging.mukulagri.com",
    DB: {},
    RATE_LIMIT: {},
    RATE_LIMIT_SALT: "test-only-secret"
  };
  const request = new Request("https://api.invalid/v1/marketplace/intakes", {
    method: "POST", headers: { Origin: "https://evil.invalid" }
  });
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 403);
});
