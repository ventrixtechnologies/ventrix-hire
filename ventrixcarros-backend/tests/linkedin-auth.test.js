const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = process.env.JWT_SECRET || "j".repeat(40);

const linkedinOAuthService = require("../src/services/linkedinOAuthService");
const authService = require("../src/services/authService");
const authController = require("../src/controllers/authController");

function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

function fakeResponse() {
  return {
    headers: {},
    redirectedTo: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    redirect(url) { this.redirectedTo = url; },
    status() { return this; },
    json(body) { this.body = body; return this; },
  };
}

const LINKEDIN_ENV = {
  LINKEDIN_CLIENT_ID: "client-id",
  LINKEDIN_CLIENT_SECRET: "client-secret",
  LINKEDIN_CALLBACK_URL: "http://localhost:5001/api/auth/linkedin/callback",
  FRONTEND_URL: "http://localhost:5173",
  FRONTEND_PAGE_PATH: undefined,
  FRONTEND_APP: undefined,
};

test("LinkedIn sign-in starts with an OpenID Connect request and a state cookie", () =>
  withEnv(LINKEDIN_ENV, () => {
    const res = fakeResponse();
    authController.beginLinkedInAuth({ query: { intent: "login" }, headers: {} }, res);

    const url = new URL(res.redirectedTo);
    assert.equal(url.origin + url.pathname, "https://www.linkedin.com/oauth/v2/authorization");
    assert.equal(url.searchParams.get("scope"), "openid profile email");
    assert.equal(url.searchParams.get("client_id"), "client-id");
    assert.match(res.headers["set-cookie"], /^ventrix_linkedin_oauth_state=/);
    assert.match(res.headers["set-cookie"], /Path=\/api\/auth\/linkedin\/callback/);
  }));

test("LinkedIn state from another provider is rejected", () =>
  withEnv(LINKEDIN_ENV, () => {
    const jwt = require("jsonwebtoken");
    const googleStyleState = jwt.sign({ nonce: "n", intent: "login" }, process.env.JWT_SECRET);
    assert.throws(
      () => linkedinOAuthService.validateState(googleStyleState, googleStyleState),
      /invalid or expired/
    );
  }));

test("LinkedIn callback logs the company in and returns to the React login page", (t) =>
  withEnv(LINKEDIN_ENV, async () => {
    const { state } = linkedinOAuthService.createAuthorizationRequest("login", "");
    t.mock.method(linkedinOAuthService, "verifyLinkedInCode", async () => ({
      email: "hr@acme.test",
      name: "Asha HR",
    }));
    let received;
    t.mock.method(authService, "loginWithGoogle", async (details) => {
      received = details;
      return {
        token: "signed-token",
        isNewUser: false,
        user: { id: 7, name: "Asha HR", email: "hr@acme.test", role: "recruiter" },
      };
    });

    const res = fakeResponse();
    await authController.completeLinkedInAuth(
      {
        query: { state, code: "auth-code" },
        headers: { cookie: `ventrix_linkedin_oauth_state=${encodeURIComponent(state)}` },
      },
      res
    );

    assert.equal(received.providerLabel, "LinkedIn");
    assert.equal(received.intent, "login");
    const url = new URL(res.redirectedTo);
    assert.equal(url.pathname, "/login");
    const fragment = new URLSearchParams(url.hash.slice(1));
    assert.equal(fragment.get("google_token"), "signed-token");
    assert.equal(fragment.get("google_next"), "/dashboard");
  }));

test("OAuth redirects keep using .html pages for the old HTML app", () =>
  withEnv({ ...LINKEDIN_ENV, FRONTEND_APP: "html" }, () => {
    const res = fakeResponse();
    authController.completeLinkedInAuth({ query: { state: "bad" }, headers: {} }, res);
    return new Promise((resolve) => setImmediate(resolve)).then(() => {
      assert.match(res.redirectedTo, /\/signup\.html#google_error=/);
    });
  }));
