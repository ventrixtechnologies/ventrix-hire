const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const sequelize = require("../config/database");
const User = require("../models/User");
const Company = require("../models/Company");
const LoginOtp = require("../models/LoginOtp");
const SignupOtp = require("../models/SignupOtp");
const PasswordResetOtp = require("../models/PasswordResetOtp");
const emailService = require("./emailService");
const { Op } = require("sequelize");
const CompanyInvitation = require("../models/CompanyInvitation");
const { isOrphanCompany } = require("./orphanCompany");
const { ensureDemoAccess } = require("./demoAccountService");
async function register({
  name,
  email,
  password,
  role,
  companyName,
  inviteCode,
}) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const normalizedCompanyName = companyName?.trim();
  const cleanInviteCode = String(inviteCode || "").trim();
  const isRecruiter = role === "recruiter";

  if (cleanInviteCode && !isRecruiter) {
    const error = new Error("Only recruiter accounts can use an invitation code.");
    error.status = 400;
    throw error;
  }

  if (isRecruiter && !cleanInviteCode && !normalizedCompanyName) {
    const error = new Error(
      "Enter your company name or use an invitation code."
    );
    error.status = 400;
    throw error;
  }

  let invitation = null;

  if (cleanInviteCode) {
    if (!/^\d{6}$/.test(cleanInviteCode)) {
      const error = new Error("Enter the 6-digit invitation code.");
      error.status = 400;
      throw error;
    }

    invitation = await CompanyInvitation.findOne({
      where: {
        invited_email: normalizedEmail,
        used_at: null,
      },
      order: [["created_at", "DESC"]],
    });

    if (!invitation) {
      const error = new Error(
        "No active invitation was found for this email address."
      );
      error.status = 404;
      throw error;
    }

    if (invitation.expires_at <= new Date()) {
      await invitation.update({ used_at: new Date() });
      const error = new Error("The invitation code has expired.");
      error.status = 400;
      throw error;
    }

    if (invitation.attempts >= 5) {
      await invitation.update({ used_at: new Date() });
      const error = new Error(
        "Too many incorrect attempts. Ask the company to send a new invitation."
      );
      error.status = 429;
      throw error;
    }

    const codeMatches = await bcrypt.compare(
      cleanInviteCode,
      invitation.code_hash
    );

    if (!codeMatches) {
      const attempts = invitation.attempts + 1;
      await invitation.update({
        attempts,
        ...(attempts >= 5 ? { used_at: new Date() } : {}),
      });

      const error = new Error("The invitation code is incorrect.");
      error.status = attempts >= 5 ? 429 : 400;
      throw error;
    }
  }

  const existingUser = await User.findOne({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const error = new Error("An account with this email already exists.");
    error.status = 409;
    throw error;
  }

  if (isRecruiter && !invitation) {
    const existingCompany = await Company.findOne({
      where: { email: normalizedEmail },
    });

    // A company left with no users can be taken over by signing up again.
    if (existingCompany && !(await isOrphanCompany(existingCompany))) {
      const error = new Error(
        "A company account with this email already exists."
      );
      error.status = 409;
      throw error;
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await sequelize.transaction(async (transaction) => {
    let company = null;

    if (invitation) {
      const lockedInvitation = await CompanyInvitation.findByPk(
        invitation.id,
        {
          transaction,
          lock: transaction.LOCK.UPDATE,
        }
      );

      if (
        !lockedInvitation ||
        lockedInvitation.used_at ||
        lockedInvitation.expires_at <= new Date()
      ) {
        const error = new Error(
          "This invitation is no longer active. Ask the company to send a new one."
        );
        error.status = 400;
        throw error;
      }

      const codeStillMatches = await bcrypt.compare(
        cleanInviteCode,
        lockedInvitation.code_hash
      );

      if (!codeStillMatches) {
        const error = new Error("The invitation code is incorrect.");
        error.status = 400;
        throw error;
      }

      company = await Company.findByPk(lockedInvitation.company_id, {
        transaction,
      });

      if (!company) {
        const error = new Error("The inviting company was not found.");
        error.status = 404;
        throw error;
      }

      const invitedUser = await User.create(
        {
          name: normalizedName,
          email: normalizedEmail,
          password_hash: passwordHash,
          role: "recruiter",
          company_id: company.id,
        },
        { transaction }
      );

      await lockedInvitation.update(
        { used_at: new Date() },
        { transaction }
      );

      return invitedUser;
    }

    if (isRecruiter) {
      const orphan = await Company.findOne({
        where: { email: normalizedEmail },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (orphan && !(await isOrphanCompany(orphan, transaction))) {
        const error = new Error("A company account with this email already exists.");
        error.status = 409;
        throw error;
      }
      company = orphan
        ? await orphan.update({ name: normalizedCompanyName }, { transaction })
        : await Company.create(
            {
              name: normalizedCompanyName,
              email: normalizedEmail,
              status: "pending",
            },
            { transaction }
          );
    }

    return User.create(
      {
        name: normalizedName,
        email: normalizedEmail,
        password_hash: passwordHash,
        role: isRecruiter ? "recruiter" : "candidate",
        company_id: company ? company.id : null,
      },
      { transaction }
    );
  });

  await sendOtp(user, SignupOtp);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      company_id: user.company_id,
    },
    otpRequired: true,
    message: "A verification code was sent to your email.",
  };
}

async function sendOtp(user, OtpModel, minutes = 1) {
  await OtpModel.update(
    { used_at: new Date() },
    { where: { user_id: user.id, used_at: null } }
  );

  const code = crypto.randomInt(100000, 1000000).toString();
  const otpRecord = await OtpModel.create({
    user_id: user.id,
    code_hash: await bcrypt.hash(code, 10),
    expires_at: new Date(Date.now() + minutes * 60 * 1000),
    attempts: 0,
    used_at: null,
  });

  try {
    await emailService.sendOtpEmail(user.email, code, minutes);
  } catch (error) {
    console.error("Resend email error:", error);
    await otpRecord.update({ used_at: new Date() });

    const sendError = new Error("Could not send the verification code. Try again.");
    sendError.status = 503;
    sendError.cause = error;
    throw sendError;
  }
}

async function resendSignupOtp({ email }) {
  const user = await User.findOne({
    where: { email: email.trim().toLowerCase() },
  });

  if (!user) {
    const error = new Error("No account was found for that email address.");
    error.status = 404;
    throw error;
  }

  const latestOtp = await SignupOtp.findOne({
    where: { user_id: user.id },
    order: [["created_at", "DESC"]],
  });

  if (!latestOtp || latestOtp.verified_at) {
    const error = new Error("This account does not need signup verification.");
    error.status = 400;
    throw error;
  }

  await sendOtp(user, SignupOtp);
  return { message: "A new verification code was sent to your email." };
}

// Ventrix Hire is for companies. Job seekers who apply through the job portal also get a
// "candidate" row here, but they have no dashboard, so stop them before sending a code.
function assertCompanyAccount(user) {
  if (user && user.role === "candidate") {
    const portal = String(process.env.JOB_PORTAL_URL || "https://ventrixcarrosai.vercel.app").replace(/\/+$/, "");
    const error = new Error(
      `This email is registered as a job seeker. Ventrix Hire is for companies. ` +
        `Log in to the job portal at ${portal}, or sign up here with your company email.`
    );
    error.status = 403;
    throw error;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({
    where: { email: email.trim().toLowerCase() },
  });

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    const error = new Error("Email or password is incorrect.");
    error.status = 401;
    throw error;
  }

  assertCompanyAccount(user);

  const pendingSignupOtp = await SignupOtp.findOne({
    where: { user_id: user.id, verified_at: null },
  });

  if (pendingSignupOtp) {
    const error = new Error(
      "Verify your email from the signup page before logging in."
    );
    error.status = 403;
    throw error;
  }

  await ensureDemoAccess(user);

  if (loginOtpRequired()) {
    await sendOtp(user, LoginOtp, LOGIN_OTP_MINUTES);

    return {
      otpRequired: true,
      email: user.email,
      message: "We sent a 6-digit login code to your email.",
    };
  }

  return {
    token: jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    ),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

const LOGIN_OTP_MINUTES = 5;
const RESET_OTP_MINUTES = 10;

// Password logins need an emailed code unless LOGIN_OTP_REQUIRED is "false".
// Google and LinkedIn logins skip it because those providers already verify the email.
function loginOtpRequired() {
  return String(process.env.LOGIN_OTP_REQUIRED || "true").trim().toLowerCase() !== "false";
}

const RESET_REQUESTED_MESSAGE =
  "If an account uses that email, we sent a password reset code to it.";

async function requestPasswordReset({ email }) {
  const user = await User.findOne({
    where: { email: String(email || "").trim().toLowerCase() },
  });

  // Same answer whether or not the account exists, so the form can't be used to find accounts.
  if (!user) {
    return { message: RESET_REQUESTED_MESSAGE };
  }

  const recent = await PasswordResetOtp.findOne({
    where: {
      user_id: user.id,
      created_at: { [Op.gt]: new Date(Date.now() - 60 * 1000) },
    },
  });
  // At most one email a minute. Answer the same way so this doesn't reveal the account.
  if (recent) {
    return { message: RESET_REQUESTED_MESSAGE };
  }

  await PasswordResetOtp.update(
    { used_at: new Date() },
    { where: { user_id: user.id, used_at: null } }
  );

  const code = crypto.randomInt(100000, 1000000).toString();
  const record = await PasswordResetOtp.create({
    user_id: user.id,
    code_hash: await bcrypt.hash(code, 10),
    expires_at: new Date(Date.now() + RESET_OTP_MINUTES * 60 * 1000),
    attempts: 0,
    used_at: null,
  });

  try {
    await emailService.sendPasswordResetEmail(user.email, code, RESET_OTP_MINUTES);
  } catch (error) {
    console.error("Password reset email error:", error);
    await record.update({ used_at: new Date() });
    const sendError = new Error("Could not send the reset code. Try again.");
    sendError.status = 503;
    throw sendError;
  }

  return { message: RESET_REQUESTED_MESSAGE };
}

async function resetPassword({ email, code, password }) {
  const invalid = () => {
    const error = new Error("The code is invalid or expired.");
    error.status = 400;
    return error;
  };

  if (!/^\d{6}$/.test(String(code || ""))) {
    const error = new Error("Enter the 6-digit code from the email.");
    error.status = 400;
    throw error;
  }

  const user = await User.findOne({
    where: { email: String(email || "").trim().toLowerCase() },
  });
  if (!user) throw invalid();

  const record = await PasswordResetOtp.findOne({
    where: { user_id: user.id, used_at: null },
    order: [["created_at", "DESC"]],
  });

  if (!record || record.expires_at <= new Date()) {
    if (record) await record.update({ used_at: new Date() });
    throw invalid();
  }

  if (!(await bcrypt.compare(String(code), record.code_hash))) {
    const attempts = record.attempts + 1;
    await record.update({
      attempts,
      used_at: attempts >= 5 ? new Date() : null,
    });
    if (attempts >= 5) {
      const error = new Error("Too many wrong codes. Ask for a new code.");
      error.status = 429;
      throw error;
    }
    throw invalid();
  }

  const now = new Date();
  await sequelize.transaction(async (transaction) => {
    await record.update({ used_at: now }, { transaction });
    await user.update(
      { password_hash: await bcrypt.hash(password, 10) },
      { transaction }
    );
    // Any login code sent before the reset stops working.
    await LoginOtp.update(
      { used_at: now },
      { where: { user_id: user.id, used_at: null }, transaction }
    );
  });

  return { message: "Your password was changed. You can log in now." };
}

async function loginWithGoogle({ email, name, intent, companyName, providerLabel = "Google" }) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim().slice(0, 100);
  const normalizedCompanyName = String(companyName || "").trim();

  if (!normalizedEmail || !normalizedName) {
    const error = new Error(`${providerLabel} did not provide the required account details.`);
    error.status = 401;
    throw error;
  }

  let user;
  let isNewUser = false;

  await sequelize.transaction(async (transaction) => {
    user = await User.findOne({
      where: { email: normalizedEmail },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (user) {
      assertCompanyAccount(user);

      const pendingSignup = await SignupOtp.findOne({
        where: { user_id: user.id, verified_at: null },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      isNewUser = Boolean(pendingSignup);

      const now = new Date();
      await SignupOtp.update(
        { used_at: now, verified_at: now },
        {
          where: { user_id: user.id, verified_at: null },
          transaction,
        }
      );
      return;
    }

    if (intent !== "signup") {
      const error = new Error(
        `No VentrixCarros account uses this ${providerLabel} email. Create an account first.`
      );
      error.status = 404;
      throw error;
    }

    if (!normalizedCompanyName) {
      const error = new Error(
        `Enter your company name in the signup form before continuing with ${providerLabel}.`
      );
      error.status = 400;
      throw error;
    }

    if (normalizedCompanyName.length > 150) {
      const error = new Error("Company name must be 150 characters or fewer.");
      error.status = 400;
      throw error;
    }

    const existingCompany = await Company.findOne({
      where: { email: normalizedEmail },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const orphan = existingCompany && (await isOrphanCompany(existingCompany, transaction));
    if (existingCompany && !orphan) {
      const error = new Error(
        `A company account with this ${providerLabel} email already exists. Contact support.`
      );
      error.status = 409;
      throw error;
    }

    // A company left with no users is taken over instead of blocking the sign-up.
    const company = orphan
      ? await existingCompany.update({ name: normalizedCompanyName }, { transaction })
      : await Company.create(
          {
            name: normalizedCompanyName,
            email: normalizedEmail,
            status: "pending",
          },
          { transaction }
        );
    const generatedPassword = crypto.randomBytes(48).toString("hex");
    user = await User.create(
      {
        name: normalizedName,
        email: normalizedEmail,
        password_hash: await bcrypt.hash(generatedPassword, 12),
        role: "recruiter",
        company_id: company.id,
      },
      { transaction }
    );
    isNewUser = true;
  });

  // Demo accounts already have a plan, so they go straight to the dashboard.
  const isDemo = await ensureDemoAccess(user);

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    token,
    isNewUser: isNewUser && !isDemo,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      company_id: user.company_id,
    },
  };
}

async function verifyLoginOtp({ email, code }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!/^\d{6}$/.test(String(code || ""))) {
    const error = new Error("Enter the six-digit verification code.");
    error.status = 400;
    throw error;
  }

  const user = await User.findOne({
    where: { email: normalizedEmail },
  });

  if (!user) {
    const error = new Error("The code is invalid or expired.");
    error.status = 401;
    throw error;
  }

  let otpRecord = await SignupOtp.findOne({
    where: { user_id: user.id, used_at: null },
    order: [["created_at", "DESC"]],
  });
    


  const isSignupOtp = Boolean(otpRecord);

  if (!otpRecord) {
    otpRecord = await LoginOtp.findOne({
      where: { user_id: user.id, used_at: null },
      order: [["created_at", "DESC"]],
    });
  }

  if (!otpRecord || otpRecord.expires_at <= new Date()) {
    if (otpRecord) {
      await otpRecord.update({ used_at: new Date() });
    }

    const error = new Error("The code is invalid or expired.");
    error.status = 401;
    throw error;
  }

  if (otpRecord.attempts >= 5) {
    await otpRecord.update({ used_at: new Date() });

    const error = new Error("Too many attempts. Request a new code.");
    error.status = 429;
    throw error;
  }

  const correct = await bcrypt.compare(String(code), otpRecord.code_hash);

  if (!correct) {
    const attempts = otpRecord.attempts + 1;

    await otpRecord.update({
      attempts,
      used_at: attempts >= 5 ? new Date() : null,
    });

    const error = new Error("The code is invalid or expired.");
    error.status = attempts >= 5 ? 429 : 401;
    throw error;
  }

  await otpRecord.update({
    used_at: new Date(),
    ...(isSignupOtp ? { verified_at: new Date() } : {}),
  });

  let invitedSignup = false;
  if (isSignupOtp && user.role === "recruiter" && user.company_id) {
    const usedInvitation = await CompanyInvitation.findOne({
      where: {
        invited_email: normalizedEmail,
        company_id: user.company_id,
        used_at: { [Op.not]: null },
      },
    });
    invitedSignup = Boolean(usedInvitation);
  }

  // Demo accounts skip payment and company checks after signing up.
  const isDemo = await ensureDemoAccess(user);
  const skipPayment = invitedSignup || isDemo;

  return {
    ...(!isSignupOtp || skipPayment
      ? {
          token: jwt.sign(
            { sub: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
          ),
        }
      : {}),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    ...(isDemo ? { demo: true } : {}),
    ...(isSignupOtp && !skipPayment
      ? {
          paymentToken: jwt.sign(
            { sub: user.id, role: user.role, purpose: "signup_payment" },
            process.env.JWT_SECRET,
            { expiresIn: "30m" }
          ),
        }
      : {}),
  };
}

async function getCurrentUser(userId) {
  return User.findByPk(userId, {
    attributes: { exclude: ["password_hash"] },
  });
}

module.exports = {
  register,
  resendSignupOtp,
  login,
  loginWithGoogle,
  verifyLoginOtp,
  requestPasswordReset,
  resetPassword,
  getCurrentUser,
};