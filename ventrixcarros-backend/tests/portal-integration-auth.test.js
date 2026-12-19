const test = require("node:test");
const assert = require("node:assert/strict");
const portalIntegrationAuth = require("../src/middleware/portalIntegrationAuth");

function run(key, header) {
  const previous = process.env.PORTAL_INTEGRATION_KEY;
  process.env.PORTAL_INTEGRATION_KEY = key;
  const result = { status: 200, nextCalled: false };
  const req = { get: (name) => (name.toLowerCase() === "x-portal-key" ? header : undefined) };
  const res = {
    status(code) { result.status = code; return this; },
    json(body) { result.body = body; return this; },
  };
  portalIntegrationAuth(req, res, () => { result.nextCalled = true; });
  process.env.PORTAL_INTEGRATION_KEY = previous;
  return result;
}

const KEY = "k".repeat(40);

test("portal integration is disabled when no key is configured", () => {
  const result = run("", KEY);
  assert.equal(result.status, 503);
  assert.equal(result.nextCalled, false);
});

test("portal integration rejects a missing or wrong key", () => {
  assert.equal(run(KEY, undefined).status, 401);
  assert.equal(run(KEY, "x".repeat(40)).status, 401);
  assert.equal(run(KEY, KEY.slice(1)).status, 401);
});

test("portal integration accepts the configured key", () => {
  const result = run(KEY, KEY);
  assert.equal(result.nextCalled, true);
});
