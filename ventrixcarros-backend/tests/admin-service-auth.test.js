const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const adminServiceAuth = require("../src/middleware/adminServiceAuth");

const KEY = "s".repeat(40);

function run(headers, env = {}) {
  const saved = { ...process.env };
  Object.assign(process.env, { JWT_SECRET: "j".repeat(40) }, env);
  const req = {
    headers: Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])),
    get(name) { return this.headers[name.toLowerCase()]; },
  };
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let passed = false;
  adminServiceAuth(req, res, () => { passed = true; });
  process.env = saved;
  return { req, res, passed };
}

test("the right service key is accepted as an admin", () => {
  const { req, passed } = run(
    { "X-Admin-Service-Key": KEY, "X-Admin-Actor": "Asha\r\nAdmin" },
    { ADMIN_SERVICE_KEY: KEY },
  );
  assert.equal(passed, true);
  assert.equal(req.user.role, "admin");
  assert.equal(req.user.id, null);
  assert.equal(req.user.serviceActor, "Asha  Admin");
});

test("a wrong service key is rejected", () => {
  const { res, passed } = run(
    { "X-Admin-Service-Key": "x".repeat(40) },
    { ADMIN_SERVICE_KEY: KEY },
  );
  assert.equal(passed, false);
  assert.equal(res.statusCode, 401);
});

test("the service key is refused when the server has no key set", () => {
  const { res, passed } = run({ "X-Admin-Service-Key": "" }, { ADMIN_SERVICE_KEY: "" });
  assert.equal(passed, false);
  assert.equal(res.statusCode, 503);
});

test("without the header, a recruiter token is still refused", () => {
  const token = jwt.sign({ role: "recruiter" }, "j".repeat(40), { subject: "4" });
  const { res, passed } = run({ Authorization: `Bearer ${token}` }, { ADMIN_SERVICE_KEY: KEY });
  assert.equal(passed, false);
  assert.equal(res.statusCode, 403);
});

test("without the header, an admin token still works", () => {
  const token = jwt.sign({ role: "admin" }, "j".repeat(40), { subject: "1" });
  const { req, passed } = run({ Authorization: `Bearer ${token}` }, { ADMIN_SERVICE_KEY: KEY });
  assert.equal(passed, true);
  assert.equal(req.user.role, "admin");
});
