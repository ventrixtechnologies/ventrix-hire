const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");

process.env.JWT_SECRET = "test-only-login-otp-secret";

const sequelize = require("../src/config/database");
const User = require("../src/models/User");
const LoginOtp = require("../src/models/LoginOtp");
const SignupOtp = require("../src/models/SignupOtp");
const PasswordResetOtp = require("../src/models/PasswordResetOtp");
const emailService = require("../src/services/emailService");
const authService = require("../src/services/authService");

function replace(target, key, value, t) {
  const original = target[key];
  target[key] = value;
  t.after(() => {
    target[key] = original;
  });
}

async function fakeUser(password) {
  return {
    id: 7,
    name: "Asha",
    email: "asha@example.com",
    role: "recruiter",
    password_hash: await bcrypt.hash(password, 4),
    update: async function (values) {
      Object.assign(this, values);
    },
  };
}

test("password login emails a code and returns no token", async (t) => {
  const user = await fakeUser("Secret123");
  const sent = [];
  replace(User, "findOne", async () => user, t);
  replace(SignupOtp, "findOne", async () => null, t);
  replace(LoginOtp, "update", async () => [0], t);
  replace(LoginOtp, "create", async (row) => ({ ...row, update: async () => {} }), t);
  replace(emailService, "sendOtpEmail", async (email, code, minutes) => {
    sent.push({ email, code, minutes });
  }, t);

  const result = await authService.login({ email: "Asha@Example.com", password: "Secret123" });

  assert.equal(result.otpRequired, true);
  assert.equal(result.token, undefined);
  assert.equal(sent.length, 1);
  assert.match(sent[0].code, /^\d{6}$/);
  assert.equal(sent[0].minutes, 5);
});

test("LOGIN_OTP_REQUIRED=false keeps the old one-step login", async (t) => {
  const user = await fakeUser("Secret123");
  replace(User, "findOne", async () => user, t);
  replace(SignupOtp, "findOne", async () => null, t);
  replace(process.env, "LOGIN_OTP_REQUIRED", "false", t);

  const result = await authService.login({ email: "asha@example.com", password: "Secret123" });
  assert.ok(result.token);
});

test("forgot password gives the same answer for unknown emails and sends nothing", async (t) => {
  let sent = 0;
  replace(User, "findOne", async () => null, t);
  replace(emailService, "sendPasswordResetEmail", async () => { sent += 1; }, t);

  const result = await authService.requestPasswordReset({ email: "nobody@example.com" });
  assert.match(result.message, /If an account uses that email/);
  assert.equal(sent, 0);
});

test("reset password checks the code and saves the new password", async (t) => {
  const user = await fakeUser("OldPass123");
  const record = {
    attempts: 0,
    expires_at: new Date(Date.now() + 60_000),
    code_hash: await bcrypt.hash("123456", 4),
    update: async function (values) {
      Object.assign(this, values);
    },
  };
  replace(User, "findOne", async () => user, t);
  replace(PasswordResetOtp, "findOne", async () => record, t);
  replace(LoginOtp, "update", async () => [0], t);
  replace(sequelize, "transaction", async (fn) => fn({}), t);

  await assert.rejects(
    authService.resetPassword({ email: user.email, code: "654321", password: "NewPass123" }),
    /invalid or expired/
  );
  assert.equal(record.attempts, 1);

  const result = await authService.resetPassword({
    email: user.email,
    code: "123456",
    password: "NewPass123",
  });
  assert.match(result.message, /password was changed/);
  assert.ok(record.used_at);
  assert.ok(await bcrypt.compare("NewPass123", user.password_hash));
});

test("job seeker accounts can't log in to Hire and get no code", async (t) => {
  const user = { ...(await fakeUser("Secret123")), role: "candidate" };
  let sent = 0;
  replace(User, "findOne", async () => user, t);
  replace(emailService, "sendOtpEmail", async () => { sent += 1; }, t);

  await assert.rejects(
    authService.login({ email: user.email, password: "Secret123" }),
    (error) => error.status === 403 && /job seeker/.test(error.message)
  );
  assert.equal(sent, 0);
});
