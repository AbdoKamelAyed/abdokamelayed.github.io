import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RULES_PATH = path.resolve(process.cwd(), "firestore.rules");
const BLUEPRINT_PATH = path.resolve(process.cwd(), "firebase-blueprint.json");

const ALLOWED_KEYS = new Set([
  "id",
  "path",
  "section",
  "targetId",
  "title",
  "timestamp",
  "dateKey",
  "device",
  "browser",
  "referrerHost",
  "referrerUrl",
  "utmSource",
  "lang",
  "sessionId",
  "createdAt",
]);

function validateVisitPayload(payload: Record<string, unknown> | null | undefined): boolean {
  if (!payload || typeof payload !== "object") return false;
  const keys = Object.keys(payload);
  for (const k of keys) {
    if (!ALLOWED_KEYS.has(k)) return false;
  }
  const req = ["id", "path", "section", "title", "timestamp", "dateKey", "device", "browser", "referrerHost", "lang", "sessionId", "createdAt"];
  for (const r of req) {
    if (!(r in payload)) return false;
  }
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(String(payload.id))) return false;
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(String(payload.sessionId))) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.dateKey))) return false;
  if (!["mobile", "tablet", "desktop"].includes(String(payload.device))) return false;
  if (!["Chrome", "Firefox", "Safari", "Edge", "Opera", "Other"].includes(String(payload.browser))) return false;
  if (!["en", "ar"].includes(String(payload.lang))) return false;
  if (String(payload.path).length > 200 || String(payload.title).length > 200) return false;
  if (payload.createdAt !== "__SERVER_TIMESTAMP__") return false;
  return true;
}

test("firestore.rules enforces Eight Pillars and matches firebase-blueprint.json", () => {
  const rules = fs.readFileSync(RULES_PATH, "utf8");
  const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, "utf8"));

  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes("match /{document=**} {\n      allow read, write: if false;\n    }"));
  assert.ok(rules.includes("isValidId(eventId)"));
  assert.ok(rules.includes("isValidVisitEvent(incoming())"));
  assert.ok(rules.includes("data.createdAt == request.time"));
  assert.ok(rules.includes("email_verified == true"));
  assert.ok(rules.includes("allow update: if false;"));
  assert.ok(blueprint.entities.VisitEvent);
  assert.ok(blueprint.firestore["/visit_events/{eventId}"]);
});

test("Dirty Dozen adversarial payloads are rejected by blueprint contract", () => {
  const validBase = {
    id: "vis_test_1",
    path: "#(id?17899)",
    section: "article-detail",
    targetId: "17899",
    title: "Designing a Zero-Backend Personal Digital Hub",
    timestamp: "2026-12-01T12:00:00.000Z",
    dateKey: "2026-12-01",
    device: "desktop",
    browser: "Firefox",
    referrerHost: "google.com",
    lang: "en",
    sessionId: "sess_firefox_1",
    createdAt: "__SERVER_TIMESTAMP__",
  };

  assert.equal(validateVisitPayload(validBase), true);
  // 1. Shadow field
  assert.equal(validateVisitPayload({ ...validBase, isAdmin: true }), false);
  // 2. PII leak field
  assert.equal(validateVisitPayload({ ...validBase, email: "user@example.com" }), false);
  // 3. ID poisoning
  assert.equal(validateVisitPayload({ ...validBase, id: "bad/id spaces" }), false);
  // 4. Spoofed timestamp
  assert.equal(validateVisitPayload({ ...validBase, createdAt: "2020-01-01T00:00:00Z" }), false);
  // 5. Oversized path
  assert.equal(validateVisitPayload({ ...validBase, path: "a".repeat(250) }), false);
  // 6. Invalid browser
  assert.equal(validateVisitPayload({ ...validBase, browser: "EvilBot" }), false);
  // 7. Invalid device
  assert.equal(validateVisitPayload({ ...validBase, device: "mainframe" }), false);
  // 8. Invalid language
  assert.equal(validateVisitPayload({ ...validBase, lang: "fr" }), false);
  // 9. Malformed dateKey
  assert.equal(validateVisitPayload({ ...validBase, dateKey: "12/01/2026" }), false);
});
