const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const secret = "test-only-google-auth-secret";
process.env.JWT_SECRET = secret;
process.env.GOOGLE_CLIENT_ID = "test-client-id";
process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";
process.env.GOOGLE_CALLBACK_URL =
  "http://localhost:5000/api/auth/google/callback";

const sequelize = require("../src/config/database");
const User = require("../src/models/User");
const Company = require("../src/models/Company");
const SignupOtp = require("../src/models/SignupOtp");
const emailService = require("../src/services/emailService");
const authService = require("../src/services/authService");
const googleOAuthService = require("../src/services/googleOAuthService");
const authController = require("../src/controllers/authController");

function replace(target, key, value, t) {
  const original = target[key];
  target[key] = value;
  t.after(() => {
    target[key] = original;
  });
}

function stubOtpDelivery(t) {
  let deliveredCode;
  replace(SignupOtp, "update", async () => {}, t);
  replace(SignupOtp, "create", async (values) => ({ id: 1, ...values }), t);
  replace(emailService, "sendOtpEmail", async (email, code) => {
    assert.match(email, /@/);
    deliveredCode = code;
  }, t);
  return () => deliveredCode;
}

test("Google authorization requests use signed state and required OAuth scopes", () => {
  const authorization = googleOAuthService.createAuthorizationRequest(
    "signup",
    "Example Company"
  );
  const url = new URL(authorization.url);

  assert.equal(url.origin, "https://accounts.google.com");
  assert.deepEqual(
    url.searchParams.get("scope").split(" ").sort(),
    ["email", "openid", "profile"].sort()
  );
  assert.equal(url.searchParams.get("state"), authorization.state);

  const context = googleOAuthService.validateState(
    authorization.state,
    authorization.state
  );
  assert.equal(context.intent, "signup");
  assert.equal(context.companyName, "Example Company");
  assert.throws(
    () => googleOAuthService.validateState(authorization.state, "tampered"),
    /state is invalid or expired/
  );
});

test("OAuth redirects resolve to React routes under the configured frontend path", () => {
  const originalFrontendUrl = process.env.FRONTEND_URL;
  const originalFrontendPagePath = process.env.FRONTEND_PAGE_PATH;
  process.env.FRONTEND_URL = "http://127.0.0.1:5500";
  process.env.FRONTEND_PAGE_PATH = "company app/company app";

  try {
    const redirectUrl = new URL(
      authController.getFrontendPage("signup", { google_error: "not configured" })
    );
    assert.equal(
      redirectUrl.href,
      "http://127.0.0.1:5500/company%20app/company%20app/signup#google_error=not+configured"
    );
    assert.equal(
      authController.getFrontendPage("login", {}),
      "http://127.0.0.1:5500/company%20app/company%20app/login"
    );

    process.env.FRONTEND_PAGE_PATH = "";
    assert.equal(
      authController.getFrontendPage("login", {}),
      "http://127.0.0.1:5500/login"
    );
  } finally {
    if (originalFrontendUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = originalFrontendUrl;
    }

    if (originalFrontendPagePath === undefined) {
      delete process.env.FRONTEND_PAGE_PATH;
    } else {
      process.env.FRONTEND_PAGE_PATH = originalFrontendPagePath;
    }
  }
});

test("new Google signup creates an account and requires OTP before payment", async (t) => {
  const getDeliveredCode = stubOtpDelivery(t);
  replace(sequelize, "transaction", async (callback) =>
    callback({ LOCK: { UPDATE: "UPDATE" } }), t);
  replace(User, "findOne", async () => null, t);
  replace(Company, "findOne", async () => null, t);
  replace(Company, "create", async (values) => ({
    id: 26,
    ...values,
  }), t);

  let createdUser;
  replace(User, "create", async (values) => {
    createdUser = values;
    return {
      id: 64,
      name: values.name,
      email: values.email,
      role: values.role,
      company_id: values.company_id,
    };
  }, t);

  const result = await authService.loginWithGoogle({
    email: "New.User@example.com",
    name: "New User",
    companyName: "Example Company",
    intent: "signup",
  });

  assert.equal(result.isNewUser, true);
  assert.equal(createdUser.email, "new.user@example.com");
  assert.equal(createdUser.name, "New User");
  assert.equal(createdUser.role, "recruiter");
  assert.equal(createdUser.company_id, 26);
  assert.notEqual(createdUser.password_hash, undefined);
  assert.notEqual(createdUser.password_hash, "");
  assert.equal(result.requiresOtp, true);
  assert.equal(result.token, undefined);
  assert.equal(result.paymentToken, undefined);
  assert.match(getDeliveredCode(), /^\d{6}$/);
  assert.equal(result.user.company_id, 26);
});

test("first-time Google login creates an account and sends an OTP", async (t) => {
  const getDeliveredCode = stubOtpDelivery(t);
  replace(sequelize, "transaction", async (callback) =>
    callback({ LOCK: { UPDATE: "UPDATE" } }), t);
  replace(User, "findOne", async () => null, t);
  replace(Company, "findOne", async () => null, t);

  let createdCompany;
  replace(Company, "create", async (values) => {
    createdCompany = values;
    return { id: 37, ...values };
  }, t);
  replace(User, "create", async (values) => ({
    id: 74,
    ...values,
  }), t);

  const result = await authService.loginWithGoogle({
    email: "first.time@example.com",
    name: "First Time User",
    intent: "login",
  });

  assert.equal(createdCompany.name, "First Time User");
  assert.equal(result.requiresOtp, true);
  assert.equal(result.companyName, "First Time User");
  assert.equal(result.user.id, 74);
  assert.match(getDeliveredCode(), /^\d{6}$/);
});

test("new Google users are sent to OTP verification before payment", async (t) => {
  const originalFrontendUrl = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = "http://localhost:5173";
  t.after(() => {
    if (originalFrontendUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = originalFrontendUrl;
    }
  });

  replace(googleOAuthService, "validateState", () => ({
    intent: "login",
    companyName: "",
  }), t);
  replace(googleOAuthService, "verifyGoogleCode", async () => ({
    email: "new@example.com",
    name: "New User",
  }), t);
  replace(authService, "loginWithGoogle", async () => ({
    requiresOtp: true,
    isNewUser: true,
    companyName: "New User",
    user: { id: 64, name: "New User", email: "new@example.com", role: "recruiter" },
  }), t);

  let redirectUrl;
  const response = {
    setHeader() {},
    redirect(url) {
      redirectUrl = url;
    },
  };

  await authController.completeGoogleAuth(
    {
      headers: { cookie: "" },
      query: { state: "valid-state", code: "google-code" },
      secure: false,
    },
    response
  );

  const destination = new URL(redirectUrl);
  const params = new URLSearchParams(destination.hash.slice(1));
  assert.equal(destination.pathname, "/signup");
  assert.equal(params.get("google_otp_required"), "true");
  assert.equal(params.get("google_company_name"), "New User");
  assert.equal(params.get("google_next"), null);
});

test("existing Google email logs in without creating another account", async (t) => {
  replace(sequelize, "transaction", async (callback) =>
    callback({ LOCK: { UPDATE: "UPDATE" } }), t);
  replace(User, "findOne", async () => ({
    id: 9,
    name: "Existing Account",
    email: "person@example.com",
    role: "recruiter",
    company_id: 17,
  }), t);

  replace(SignupOtp, "findOne", async () => null, t);
  replace(Company, "create", async () => {
    throw new Error("Existing users must not create another company.");
  }, t);
  replace(User, "create", async () => {
    throw new Error("Existing users must not create another account.");
  }, t);

  const result = await authService.loginWithGoogle({
    email: "PERSON@example.com",
    name: "Google Profile Name",
    intent: "login",
  });

  assert.equal(result.isNewUser, false);
  assert.equal(result.paymentToken, undefined);
  assert.equal(result.user.id, 9);
  const token = jwt.verify(result.token, secret);
  assert.equal(token.sub, 9);
  assert.equal(token.role, "recruiter");
});

test("Google signup requires a company name for a new account", async (t) => {
  replace(sequelize, "transaction", async (callback) =>
    callback({ LOCK: { UPDATE: "UPDATE" } }), t);
  replace(User, "findOne", async () => null, t);
  replace(Company, "findOne", async () => null, t);
  let companyCreateCalled = false;
  replace(Company, "create", async () => {
    companyCreateCalled = true;
  }, t);

  await assert.rejects(
    authService.loginWithGoogle({
      email: "new@example.com",
      name: "New User",
      intent: "signup",
    }),
    (error) => error.status === 400 && /company name/.test(error.message)
  );
  assert.equal(companyCreateCalled, false);
});
