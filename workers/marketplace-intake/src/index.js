const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PHONE_RE = /^(?:[+]?88)?01[3-9][0-9]{8}$/;
const MAX_BODY_BYTES = 12 * 1024;

function json(body, status, origin) {
  const headers = new Headers(JSON_HEADERS);
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
    headers.set("access-control-allow-methods", "POST, OPTIONS");
    headers.set("access-control-allow-headers", "Content-Type, Idempotency-Key");
    headers.set("access-control-max-age", "600");
  }
  return new Response(JSON.stringify(body), { status, headers });
}
function clean(value, max) {
  if (typeof value !== "string") return "";
  const safe = Array.from(value).filter(ch => {
    const code = ch.charCodeAt(0);
    return code > 31 && code !== 127;
  }).join("");
  return safe.trim().slice(0, max);
}
async function digest(value) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function fail(message, status = 400) { return { ok: false, message, status }; }

function validate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("A JSON object is required.");
  const kind = input.kind;
  if (kind !== "buyer" && kind !== "seller") return fail("Kind must be buyer or seller.");
  const name = clean(input.name, 80);
  let mobile = clean(input.mobile, 20).replace(/[ ()-]/g, "");
  if (mobile.startsWith("+880")) mobile = "0" + mobile.slice(4);
  else if (mobile.startsWith("880")) mobile = "0" + mobile.slice(3);
  const product = clean(input.product, 100);
  const district = clean(input.district, 60);
  const quantity = Number(input.quantity);
  const unit = clean(input.unit, 30);
  const price = input.priceBdt === undefined || input.priceBdt === "" ? null : Number(input.priceBdt);
  const category = clean(input.category, 50);
  const details = clean(input.details, 1000);
  const availability = clean(input.availability, 60);
  const requiredBy = clean(input.requiredBy, 10);

  if (!name || !PHONE_RE.test(mobile) || !product || !district || !unit ||
      !Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000) {
    return fail("Please provide valid name, Bangladesh mobile number, product, quantity, unit and district.");
  }
  if (kind === "seller" && (!Number.isFinite(price) || price <= 0 || price > 1000000000 || !details)) {
    return fail("Seller submissions require a valid asking price and product details.");
  }
  if (requiredBy && !(requiredBy.length === 10 && requiredBy[4] === "-" && requiredBy[7] === "-" &&
      [...requiredBy.slice(0, 4), ...requiredBy.slice(5, 7), ...requiredBy.slice(8)].every(ch => ch >= "0" && ch <= "9"))) {
    return fail("Required-by date must use YYYY-MM-DD.");
  }
  return { ok: true, value: { kind, name, mobile, product, district, quantity, unit, priceBdt: price, category, details, availability, requiredBy } };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(v => v.trim()).filter(Boolean);
    const configuration = {
      allowedOrigins: allowed.length > 0,
      databaseBinding: Boolean(env.DB),
      rateLimitBinding: Boolean(env.RATE_LIMIT),
      rateLimitSalt: typeof env.RATE_LIMIT_SALT === "string" && env.RATE_LIMIT_SALT.length > 0
    };
    const missing = Object.entries(configuration).filter(([, present]) => !present).map(([name]) => name);
    const configured = missing.length === 0;
    const url = new URL(request.url);
    // Staging-safe diagnostic: reports binding presence only; never returns secret values.
    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: configured,
        service: "marketplace-intake",
        mode: "intake-only",
        configuration,
        missing
      }, configured ? 200 : 503, origin && allowed.includes(origin) ? origin : undefined);
    }
    if (!configured) {
      return json({ ok: false, error: "Marketplace intake service is not configured." }, 503);
    }
    if (request.method === "OPTIONS") {
      if (!allowed.includes(origin)) return json({ ok: false, error: "Origin not allowed." }, 403);
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "Content-Type, Idempotency-Key", "access-control-max-age": "600", "vary": "Origin"
      }});
    }
    if (origin && !allowed.includes(origin)) return json({ ok: false, error: "Origin not allowed." }, 403);
    if (url.pathname !== "/v1/marketplace/intakes" || request.method !== "POST") {
      return json({ ok: false, error: "Not found." }, 404, origin || undefined);
    }
    if (!(request.headers.get("content-type") || "").toLowerCase().includes("application/json")) {
      return json({ ok: false, error: "Content-Type must be application/json." }, 415, origin || undefined);
    }
    const length = Number(request.headers.get("content-length") || 0);
    if (length > MAX_BODY_BYTES) return json({ ok: false, error: "Request body is too large." }, 413, origin || undefined);
    const idempotencyKey = request.headers.get("Idempotency-Key") || "";
    if (!UUID_RE.test(idempotencyKey)) return json({ ok: false, error: "A valid UUID Idempotency-Key is required." }, 400, origin || undefined);
    let raw;
    try {
      raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw new Error("large");
    } catch {
      return json({ ok: false, error: "Request body is too large or unreadable." }, 413, origin || undefined);
    }
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return json({ ok: false, error: "Malformed JSON." }, 400, origin || undefined); }
    const checked = validate(parsed);
    if (!checked.ok) return json({ ok: false, error: checked.message }, checked.status, origin || undefined);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await digest(env.RATE_LIMIT_SALT + ":" + ip);
    const limit = await env.RATE_LIMIT.limit({ key: ipHash });
    if (!limit.success) return json({ ok: false, error: "Too many requests. Please try again later." }, 429, origin || undefined);

    const idemHash = await digest(env.RATE_LIMIT_SALT + ":idem:" + idempotencyKey);
    const prior = await env.DB.prepare("SELECT reference_id FROM marketplace_intakes WHERE idempotency_hash = ?").bind(idemHash).first();
    if (prior) return json({ ok: true, reference: prior.reference_id, status: "pending_contact_verification", duplicate: true }, 200, origin || undefined);

    const item = checked.value;
    const reference = "MK-" + crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO marketplace_intakes " +
          "(reference_id, idempotency_hash, kind, name, mobile, product, category, quantity, unit, price_bdt, district, availability, details, required_by, status, contact_verified, created_at, expires_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_contact_verification', 0, ?, ?)")
          .bind(reference, idemHash, item.kind, item.name, item.mobile, item.product, item.category, item.quantity, item.unit, item.priceBdt, item.district, item.availability, item.details, item.requiredBy, now, expires),
        env.DB.prepare("INSERT INTO marketplace_audit (reference_id, event_type, created_at) VALUES (?, 'intake_received', ?)").bind(reference, now)
      ]);
    } catch {
      const duplicate = await env.DB.prepare("SELECT reference_id FROM marketplace_intakes WHERE idempotency_hash = ?").bind(idemHash).first();
      if (duplicate) return json({ ok: true, reference: duplicate.reference_id, status: "pending_contact_verification", duplicate: true }, 200, origin || undefined);
      return json({ ok: false, error: "The request could not be accepted. Please retry with the same idempotency key." }, 503, origin || undefined);
    }
    return json({ ok: true, reference, status: "pending_contact_verification", message: "Received for review. This does not publish a listing or connect counterparties." }, 201, origin || undefined);
  }
};

export { validate };
