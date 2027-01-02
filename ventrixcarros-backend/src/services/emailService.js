function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing from .env");
  }

  if (!from) {
    throw new Error("RESEND_FROM_EMAIL is missing from .env");
  }

  return { apiKey, from };
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[character]);
}

// Common email delivery function
async function sendEmail({
  email,
  subject,
  text,
  html,
  idempotencyKey,
  replyTo,
}) {
  const { apiKey, from } = getResendConfig();

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  let response;

  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      body: JSON.stringify({
        from,
        to: [email],
        subject,
        text,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
  } catch {
    const error = new Error(
      "Email provider could not be reached."
    );

    error.retryable = true;

    throw error;
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      result.message ||
      `Resend email request failed (${response.status}).`
    );

    error.status = response.status;

    error.retryable =
      response.status === 429 || response.status >= 500;

    throw error;
  }

  return {
    accepted: true,

    providerMessageId:
      typeof result.id === "string" && result.id.trim()
        ? result.id.trim()
        : null,
  };
}

// OTP verification email
async function sendOtpEmail(email, code, minutes = 1) {
  const expiry = minutes === 1 ? "1 minute" : `${minutes} minutes`;

  await sendEmail({
    email,

    subject: "Your VentrixHire verification code",

    text:
      `Your verification code is ${code}. ` +
      `It expires in ${expiry}.`,

    html: `
      <p>Your VentrixHire verification code is:</p>

      <p style="font-size:24px;font-weight:bold;letter-spacing:4px">
        ${escapeHTML(code)}
      </p>

      <p>This code expires in ${escapeHTML(expiry)}.</p>
    `,
  });
}

async function sendPasswordResetEmail(email, code, minutes = 10) {
  await sendEmail({
    email,

    subject: "Reset your VentrixHire password",

    text:
      `Your password reset code is ${code}. It expires in ${minutes} minutes.\n\n` +
      `If you did not ask to reset your password, ignore this email. ` +
      `Your password stays the same.`,

    html: `
      <p>Use this code to reset your VentrixHire password:</p>

      <p style="font-size:24px;font-weight:bold;letter-spacing:4px">
        ${escapeHTML(code)}
      </p>

      <p>This code expires in ${Number(minutes)} minutes.</p>
      <p>If you did not ask to reset your password, ignore this email. Your password stays the same.</p>
    `,
  });
}

// Company invitation email
async function sendCompanyInviteEmail(
  email,
  companyName,
  code
) {
  const safeCompanyName = escapeHTML(companyName);
  const safeEmail = escapeHTML(email);
  const safeCode = escapeHTML(code);

  await sendEmail({
    email,

    subject:
      `Invitation to join ${companyName} on VentrixHire`,

    text:
      `${companyName} invited you to join its VentrixHire team.\n\n` +
      `If you do not have a VentrixHire account, open the signup page, ` +
      `use this email address (${email}), enter the invitation code, and ` +
      `leave the company name blank. The code is ${code} and expires in 24 hours.\n\n` +
      `If you already have a recruiter account that is not linked to a company, ` +
      `sign in, open Company Profile, and choose Accept invitation.`,

    html: `
      <p>
        <strong>${safeCompanyName}</strong> invited you to join
        its VentrixHire team.
      </p>

      <p>
        If you do not have a VentrixHire account, open the
        signup page, use this email address
        (<strong>${safeEmail}</strong>), enter the invitation
        code, and leave the company name blank.
      </p>

      <p>Your invitation code is:</p>

      <p style="font-size:24px;font-weight:bold;letter-spacing:4px">
        ${safeCode}
      </p>

      <p>The code expires in 24 hours.</p>

      <p>
        If you already have a recruiter account that is not
        linked to a company, sign in, open Company Profile,
        and choose <strong>Accept invitation</strong>.
      </p>
    `,
  });
}

// Company-specific subscription renewal reminder
async function sendRenewalReminderEmail(
  email,
  companyName,
  planName,
  expiryDate,
  idempotencyKey
) {
  const safeCompanyName = escapeHTML(companyName);
  const safePlanName = escapeHTML(planName);
  const safeExpiryDate = escapeHTML(expiryDate);

  return sendEmail({
    email,

    subject:
      `${companyName} - Subscription expires in 3 days | VentrixHire`,

    idempotencyKey,

    text:
      `Dear ${companyName} Team,\n\n` +
      `Your VentrixHire subscription will expire in 3 days.\n\n` +
      `Company Name: ${companyName}\n` +
      `Current Plan: ${planName}\n` +
      `Expiry Date: ${expiryDate}\n\n` +
      `Please renew your subscription before the expiry date ` +
      `to continue accessing our recruitment services without interruption.\n\n` +
      `Log in to your VentrixHire account and visit the ` +
      `Subscription page to renew.\n\n` +
      `Thank you for choosing VentrixHire.\n\n` +
      `Best regards,\nVentrixHire Team`,

    html: `
      <div style="
        background:#f4f6fa;
        padding:24px;
        font-family:Arial,sans-serif;
      ">

        <div style="
          max-width:600px;
          margin:auto;
          background:#ffffff;
          border-radius:12px;
          overflow:hidden;
        ">

          <!-- Email header -->
          <div style="
            background:#101d38;
            padding:28px;
            text-align:center;
            color:#ffffff;
          ">

            <h1 style="margin:0;font-size:26px;">
              VentrixHire
            </h1>

            <p style="margin:8px 0 0;color:#cbd5e1;">
              AI-Powered Recruitment Platform
            </p>

          </div>

          <!-- Email content -->
          <div style="padding:30px;color:#334155;">

            <h2 style="color:#101d38;">
              Subscription Renewal Reminder
            </h2>

            <p>
              Dear <strong>${safeCompanyName}</strong> Team,
            </p>

            <p>
              Your VentrixHire subscription will expire in
              <strong>3 days.</strong>
            </p>

            <!-- Expiry warning -->
            <div style="
              background:#fff7ed;
              border:1px solid #fed7aa;
              border-radius:8px;
              padding:16px;
              margin:24px 0;
              color:#9a3412;
            ">
              Please renew your subscription before the expiry
              date to avoid interruption to your recruitment
              services.
            </div>

            <!-- Company subscription details -->
            <table style="
              width:100%;
              border-collapse:collapse;
              font-size:14px;
            ">

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Company Name
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safeCompanyName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Current Plan
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safePlanName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Expiry Date
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                  color:#dc2626;
                ">
                  <strong>${safeExpiryDate}</strong>
                </td>
              </tr>

            </table>

            <p style="margin-top:24px;">
              Log in to your VentrixHire account and visit
              the <strong>Subscription</strong> page to renew
              your plan.
            </p>

            <p>
              Thank you for choosing VentrixHire.
            </p>

            <p>
              Best regards,<br>
              <strong>VentrixHire Team</strong>
            </p>

          </div>

          <!-- Email footer -->
          <div style="
            background:#101d38;
            color:#cbd5e1;
            padding:20px;
            text-align:center;
            font-size:12px;
          ">

            VentrixHire | AI-Powered Recruitment Platform

            <br><br>

            This is an automated subscription notification.

          </div>

        </div>

      </div>
    `,
  });
}

// Company-specific subscription expired notification
async function sendSubscriptionExpiredEmail(
  email,
  companyName,
  planName,
  expiryDate,
  idempotencyKey
) {
  const safeCompanyName = escapeHTML(companyName);
  const safePlanName = escapeHTML(planName);
  const safeExpiryDate = escapeHTML(expiryDate);

  return sendEmail({
    email,

    subject:
      `${companyName} - Subscription Expired | VentrixHire`,

    idempotencyKey,

    text:
      `Dear ${companyName} Team,\n\n` +
      `Your VentrixHire subscription has expired.\n\n` +
      `Company Name: ${companyName}\n` +
      `Expired Plan: ${planName}\n` +
      `Expiry Date: ${expiryDate}\n\n` +
      `Access to subscription-based recruitment features is restricted.\n\n` +
      `Please renew your subscription to restore access to your plan's features.\n\n` +
      `Log in to your VentrixHire account and visit the Subscription page to renew.\n\n` +
      `Thank you for choosing VentrixHire.\n\n` +
      `Best regards,\nVentrixHire Team`,

    html: `
      <div style="
        background:#f4f6fa;
        padding:24px;
        font-family:Arial,sans-serif;
      ">

        <div style="
          max-width:600px;
          margin:auto;
          background:#ffffff;
          border-radius:12px;
          overflow:hidden;
        ">

          <div style="
            background:#101d38;
            padding:28px;
            text-align:center;
            color:#ffffff;
          ">

            <h1 style="margin:0;font-size:26px;">
              VentrixHire
            </h1>

            <p style="margin:8px 0 0;color:#cbd5e1;">
              AI-Powered Recruitment Platform
            </p>

          </div>

          <div style="padding:30px;color:#334155;">

            <h2 style="color:#dc2626;">
              Your Subscription Has Expired
            </h2>

            <p>
              Dear <strong>${safeCompanyName}</strong> Team,
            </p>

            <p>
              Your VentrixHire subscription has expired.
            </p>

            <div style="
              background:#fef2f2;
              border:1px solid #fecaca;
              border-radius:8px;
              padding:16px;
              margin:24px 0;
              color:#991b1b;
            ">
              Access to subscription-based recruitment
              features is restricted. Please renew your
              subscription to restore access.
            </div>

            <table style="
              width:100%;
              border-collapse:collapse;
              font-size:14px;
            ">

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Company Name
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safeCompanyName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Expired Plan
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safePlanName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Expiry Date
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                  color:#dc2626;
                ">
                  <strong>${safeExpiryDate}</strong>
                </td>
              </tr>

              <tr>
                <td style="padding:12px;">
                  Subscription Status
                </td>

                <td style="padding:12px;color:#dc2626;">
                  <strong>Expired</strong>
                </td>
              </tr>

            </table>

            <h3 style="color:#101d38;">
              How to renew your subscription
            </h3>

            <ol style="line-height:1.8;">
              <li>Log in to your VentrixHire account.</li>
              <li>Navigate to the Subscription page.</li>
              <li>Select your preferred subscription plan.</li>
              <li>Complete the payment process.</li>
            </ol>

            <p>
              Thank you for choosing VentrixHire.
            </p>

            <p>
              Best regards,<br>
              <strong>VentrixHire Team</strong>
            </p>

          </div>

          <div style="
            background:#101d38;
            color:#cbd5e1;
            padding:20px;
            text-align:center;
            font-size:12px;
          ">

            VentrixHire | AI-Powered Recruitment Platform

            <br><br>

            This is an automated subscription notification.

          </div>

        </div>

      </div>
    `,
  });
}

// Company-specific successful subscription payment email
// Supports both first-time purchases and renewals
async function sendSubscriptionRenewedEmail(
  email,
  companyName,
  planName,
  expiryDate,
  idempotencyKey
) {
  const safeCompanyName = escapeHTML(companyName);
  const safePlanName = escapeHTML(planName);
  const safeExpiryDate = escapeHTML(expiryDate);

  return sendEmail({
    email,

    subject:
      `${companyName} - Subscription Payment Successful | VentrixHire`,

    idempotencyKey,

    text:
      `Dear ${companyName} Team,\n\n` +
      `Your subscription payment has been successfully verified.\n\n` +
      `Company Name: ${companyName}\n` +
      `Subscription Plan: ${planName}\n` +
      `Subscription Expiry Date: ${expiryDate}\n` +
      `Payment Status: Successful\n` +
      `Subscription Status: Active\n\n` +
      `Your VentrixHire subscription is now active.\n\n` +
      `You can access the recruitment features included in your subscription plan.\n\n` +
      `Log in to your VentrixHire account to view your subscription details and billing history.\n\n` +
      `Thank you for choosing VentrixHire.\n\n` +
      `Best regards,\nVentrixHire Team`,

    html: `
      <div style="
        background:#f4f6fa;
        padding:24px;
        font-family:Arial,sans-serif;
      ">

        <div style="
          max-width:600px;
          margin:auto;
          background:#ffffff;
          border-radius:12px;
          overflow:hidden;
        ">

          <!-- Email header -->
          <div style="
            background:#101d38;
            padding:28px;
            text-align:center;
            color:#ffffff;
          ">

            <h1 style="margin:0;font-size:26px;">
              VentrixHire
            </h1>

            <p style="margin:8px 0 0;color:#cbd5e1;">
              AI-Powered Recruitment Platform
            </p>

          </div>

          <!-- Email content -->
          <div style="padding:30px;color:#334155;">

            <h2 style="color:#15803d;">
              Subscription Payment Successful
            </h2>

            <p>
              Dear <strong>${safeCompanyName}</strong> Team,
            </p>

            <p>
              Your subscription payment has been
              successfully verified.
            </p>

            <!-- Payment confirmation -->
            <div style="
              background:#f0fdf4;
              border:1px solid #bbf7d0;
              border-radius:8px;
              padding:16px;
              margin:24px 0;
              color:#166534;
            ">

              <strong>Payment Successful</strong>

              <p style="margin:8px 0 0;">
                Your VentrixHire subscription is now active.
              </p>

            </div>

            <!-- Subscription details -->
            <table style="
              width:100%;
              border-collapse:collapse;
              font-size:14px;
            ">

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Company Name
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safeCompanyName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Subscription Plan
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safePlanName}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Subscription Expiry Date
                </td>

                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>${safeExpiryDate}</strong>
                </td>
              </tr>

              <tr>
                <td style="
                  padding:12px;
                  border-bottom:1px solid #e2e8f0;
                ">
                  Payment Status
                </td>

                <td style="
                  padding:12px;
                  color:#15803d;
                  border-bottom:1px solid #e2e8f0;
                ">
                  <strong>Successful</strong>
                </td>
              </tr>

              <tr>
                <td style="padding:12px;">
                  Subscription Status
                </td>

                <td style="padding:12px;color:#15803d;">
                  <strong>Active</strong>
                </td>
              </tr>

            </table>

            <h3 style="color:#101d38;">
              Your recruitment services
            </h3>

            <p>
              You can access the recruitment features
              included in your subscription plan.
            </p>

            <p>
              Log in to your VentrixHire account to
              view your subscription details and
              billing history.
            </p>

            <p>
              Thank you for choosing VentrixHire.
            </p>

            <p>
              Best regards,<br>
              <strong>VentrixHire Team</strong>
            </p>

          </div>

          <!-- Email footer -->
          <div style="
            background:#101d38;
            color:#cbd5e1;
            padding:20px;
            text-align:center;
            font-size:12px;
          ">

            VentrixHire | AI-Powered Recruitment Platform

            <br><br>

            This is an automated subscription notification.

          </div>

        </div>

      </div>
    `,
  });
}

// Candidate shortlisted email
async function sendCandidateShortlistedEmail({
  candidateName,
  candidateEmail,
  companyName,
  jobTitle,
}) {
  const safeCandidateName = escapeHTML(candidateName);
  const safeCompanyName = escapeHTML(companyName);
  const safeJobTitle = escapeHTML(jobTitle);

  await sendEmail({
    email: candidateEmail,

    subject:
      `Congratulations! You Have Been Shortlisted – ${companyName}`,

    text:
      `Dear ${candidateName},\n\n` +
      `Congratulations!\n\n` +
      `We are pleased to inform you that you have been shortlisted ` +
      `for the position of ${jobTitle} at ${companyName}.\n\n` +
      `After reviewing your profile, skills and qualifications, ` +
      `we are happy to inform you that your application has been shortlisted.\n\n` +
      `Our recruitment team will contact you shortly regarding ` +
      `the next steps in the selection process.\n\n` +
      `Thank you for your interest in ${companyName}.\n\n` +
      `Best regards,\n${companyName}\nRecruitment Team`,

    html: `
      <p>Dear <strong>${safeCandidateName}</strong>,</p>

      <p><strong>Congratulations!</strong></p>

      <p>
        We are pleased to inform you that you have been
        shortlisted for the position of
        <strong>${safeJobTitle}</strong> at
        <strong>${safeCompanyName}</strong>.
      </p>

      <p>
        After reviewing your profile, skills and qualifications,
        we are happy to inform you that your application has
        been shortlisted.
      </p>

      <p>
        Our recruitment team will contact you shortly regarding
        the next steps in the selection process.
      </p>

      <p>
        Thank you for your interest in
        <strong>${safeCompanyName}</strong>.
      </p>

      <p>
        Best regards,<br>
        <strong>${safeCompanyName}</strong><br>
        Recruitment Team
      </p>
    `,
  });
}

// Tells the hiring team that a candidate applied to one of its jobs.
async function sendNewApplicationAlertEmail({
  email,
  companyName,
  jobTitle,
  candidateName,
  candidateEmail,
  reviewUrl,
  idempotencyKey,
}) {
  const safeCompany = escapeHTML(companyName);
  const safeJob = escapeHTML(jobTitle);
  const safeName = escapeHTML(candidateName);
  const safeCandidateEmail = escapeHTML(candidateEmail);
  const appliedAt = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return sendEmail({
    email,
    subject: `New application: ${candidateName} for ${jobTitle}`,
    idempotencyKey,
    text:
      `Hello,\n\n` +
      `${candidateName}${candidateEmail ? ` (${candidateEmail})` : ""} applied for ` +
      `${jobTitle} at ${companyName} on ${appliedAt} IST.\n\n` +
      (reviewUrl ? `Review the application: ${reviewUrl}\n\n` : "") +
      `VentrixHire`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#172033">
        <h2 style="color:#2563eb;margin-top:0">New application received</h2>
        <p><strong>${safeName}</strong>${safeCandidateEmail ? ` (${safeCandidateEmail})` : ""}
          applied for <strong>${safeJob}</strong> at <strong>${safeCompany}</strong>.</p>
        <p style="color:#64748b">Applied on ${escapeHTML(appliedAt)} IST</p>
        ${
          reviewUrl
            ? `<p><a href="${escapeHTML(reviewUrl)}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Review application</a></p>`
            : ""
        }
        <p style="color:#64748b;font-size:12px">VentrixHire</p>
      </div>
    `,
  });
}

// Recruiter-composed email
async function sendRecruiterComposedEmail({
  email,
  subject,
  body,
  idempotencyKey,
}) {
  const text = body.trim();

  return sendEmail({
    email,
    subject: subject.trim(),
    text,
    html: `<div>${escapeHTML(text).replace(/\r?\n/g, "<br>")}</div>`,
    idempotencyKey,
  });
}

// Export all email functions
// Company verification emails (Hire signup, before payment)
function hireLoginUrl() {
  const base = String(process.env.FRONTEND_URL || "").trim().replace(/\/+$/, "");
  return base ? `${base}/login` : "";
}

async function sendCompanyVerificationEmail(email, { companyName, status, note }) {
  const name = String(companyName || "your company");
  const loginUrl = hireLoginUrl();
  const messages = {
    pending: {
      subject: `We're verifying ${name} | VentrixHire`,
      body: `Thanks for signing up. We're checking ${name}'s Udyam registration. This usually takes less than 24 hours. We'll email you as soon as it's done, and then you can choose your plan.`,
    },
    approved: {
      subject: `${name} is verified | VentrixHire`,
      body: `Good news: ${name} is verified. Log in to choose your plan and start hiring.`,
    },
    rejected: {
      subject: `We couldn't verify ${name} | VentrixHire`,
      body: `We couldn't verify ${name} yet.${note ? ` Reason: ${note}` : ""} Log in to check your details and submit them again, or reply to this email for help.`,
    },
  };
  const message = messages[status];
  if (!message) return;

  const showLink = status !== "pending" && loginUrl;
  await sendEmail({
    email,
    subject: message.subject,
    text: message.body + (showLink ? `\n\nLog in: ${loginUrl}` : ""),
    html: `
      <p>${escapeHTML(message.body)}</p>
      ${showLink ? `<p><a href="${escapeHTML(loginUrl)}">Log in to VentrixHire</a></p>` : ""}
    `,
  });
}

// Sent from the admin panel to companies that signed up but haven't verified yet.
async function sendVerificationReminderEmail(email, { name, companyName, rejected, note, idempotencyKey }) {
  const company = String(companyName || "your company");
  const hello = name ? `Hi ${name},` : "Hi,";
  const loginUrl = hireLoginUrl();
  const lines = rejected
    ? [
        `We couldn't verify ${company} last time${note ? ` (reason: ${note})` : ""}.`,
        "Please log in and submit your details again so you can start hiring on VentrixHire.",
      ]
    : [
        `Thanks for signing up ${company} on VentrixHire.`,
        "One step is left before you can choose a plan and post jobs: verify your company.",
      ];
  const steps = [
    "Log in to VentrixHire.",
    "On the Verify company page, pick your state.",
    "Enter your GSTIN (approved straight away) or, if you have no GST, your Udyam number (checked within 24 hours).",
  ];
  await sendEmail({
    email,
    idempotencyKey,
    subject: `Verify ${company} to start hiring | VentrixHire`,
    text:
      `${hello}\n\n${lines.join(" ")}\n\n` +
      steps.map((x, i) => `${i + 1}. ${x}`).join("\n") +
      (loginUrl ? `\n\nLog in: ${loginUrl}` : "") +
      "\n\nNeed help? Just reply to this email.\n\nTeam VentrixHire",
    html: `
      <p>${escapeHTML(hello)}</p>
      <p>${escapeHTML(lines.join(" "))}</p>
      <ol>${steps.map((x) => `<li>${escapeHTML(x)}</li>`).join("")}</ol>
      ${loginUrl ? `<p><a href="${escapeHTML(loginUrl)}">Verify my company</a></p>` : ""}
      <p>Need help? Just reply to this email.</p>
      <p>Team VentrixHire</p>
    `,
  });
}

async function sendVerificationReviewAlert(email, { companyName, udyamNumber, stateName }) {
  await sendEmail({
    email,
    subject: `New company to verify: ${companyName}`,
    text:
      `${companyName} signed up with Udyam number ${udyamNumber} (${stateName}).\n` +
      `Check it on the Udyam portal, then approve or reject it in the admin panel under Ventrix Hire > Verifications.`,
    html: `
      <p><strong>${escapeHTML(companyName)}</strong> signed up with Udyam number
      <strong>${escapeHTML(udyamNumber)}</strong> (${escapeHTML(stateName)}).</p>
      <p>Check it on the Udyam portal, then approve or reject it in the admin panel under
      Ventrix Hire &gt; Verifications.</p>
    `,
  });
}

// New support ticket, sent to the admin. Replying in the mail app goes to the customer.
async function sendSupportTicketAlert(email, q) {
  const rows = [
    ["Ticket", q.ticket_number],
    ["Name", q.customer_name],
    ["Email", q.email],
    ["Phone", q.phone_number],
    ["Company", q.company_name],
    ["Category", q.category],
    ["Priority", q.priority],
  ];
  await sendEmail({
    email,
    replyTo: q.email,
    subject: `New support ticket ${q.ticket_number}: ${q.subject}`,
    text:
      rows.map(([k, v]) => `${k}: ${v || "-"}`).join("\n") +
      `\n\nSubject: ${q.subject}\n\n${q.description}\n\n` +
      "Reply from the admin panel under Ventrix Hire > Support, or reply to this email.",
    html: `
      <p>A company sent a new support ticket on Ventrix Hire.</p>
      <table cellpadding="4" style="border-collapse:collapse">
        ${rows.map(([k, v]) => `<tr><td style="color:#64748b">${k}</td><td><strong>${escapeHTML(v || "-")}</strong></td></tr>`).join("")}
      </table>
      <p><strong>${escapeHTML(q.subject)}</strong></p>
      <p style="white-space:pre-wrap">${escapeHTML(q.description)}</p>
      <p>Reply from the admin panel under Ventrix Hire &gt; Support, or reply to this email.</p>
    `,
  });
}

// The admin's answer to a support ticket, sent to the customer.
async function sendSupportReplyEmail(email, { ticketNumber, subject, name, message, replyTo }) {
  await sendEmail({
    email,
    replyTo,
    subject: `Re: [${ticketNumber}] ${subject}`,
    text: `Hi ${name || "there"},\n\n${message}\n\nTicket: ${ticketNumber}\nVentrix Hire Support`,
    html: `
      <p>Hi ${escapeHTML(name || "there")},</p>
      <p style="white-space:pre-wrap">${escapeHTML(message)}</p>
      <p style="color:#64748b">Ticket ${escapeHTML(ticketNumber)} · Ventrix Hire Support</p>
    `,
  });
}

// Sends the candidate the interview details, including the meeting link.
async function sendInterviewScheduledEmail({
  candidateName,
  candidateEmail,
  companyName,
  jobTitle,
  date,
  time,
  mode,
  meetingLink,
  interviewer,
}) {
  const modeText = { online: "Online", in_person: "In person", phone: "Phone call" }[mode] || mode;
  const lines = [
    `Position: ${jobTitle}`,
    `Date: ${date}`,
    `Time: ${time} (IST)`,
    `Mode: ${modeText}`,
    interviewer ? `Interviewer: ${interviewer}` : "",
    meetingLink ? `Meeting link: ${meetingLink}` : "",
  ].filter(Boolean);

  const safeLink = meetingLink ? escapeHTML(meetingLink) : "";
  await sendEmail({
    email: candidateEmail,
    subject: `Interview scheduled for ${jobTitle} – ${companyName}`,
    text:
      `Dear ${candidateName},\n\n` +
      `${companyName} has scheduled an interview with you.\n\n` +
      lines.join("\n") +
      `\n\nPlease join a few minutes early.\n\nBest regards,\n${companyName}\nRecruitment Team`,
    html: `
      <p>Dear <strong>${escapeHTML(candidateName)}</strong>,</p>
      <p><strong>${escapeHTML(companyName)}</strong> has scheduled an interview with you.</p>
      <p>${lines.filter((line) => !line.startsWith("Meeting link")).map(escapeHTML).join("<br>")}</p>
      ${safeLink ? `<p><a href="${safeLink}" style="display:inline-block;padding:10px 18px;background:#1d4ed8;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Join the meeting</a></p><p>Or open this link: <a href="${safeLink}">${safeLink}</a></p>` : ""}
      <p>Please join a few minutes early.</p>
      <p>Best regards,<br><strong>${escapeHTML(companyName)}</strong><br>Recruitment Team</p>
    `,
  });
}

module.exports = {
  sendSupportTicketAlert,
  sendSupportReplyEmail,
  sendOtpEmail,
  sendPasswordResetEmail,
  sendCompanyVerificationEmail,
  sendVerificationReviewAlert,
  sendVerificationReminderEmail,
  sendCompanyInviteEmail,
  sendRenewalReminderEmail,
  sendSubscriptionExpiredEmail,
  sendSubscriptionRenewedEmail,
  sendCandidateShortlistedEmail,
  sendNewApplicationAlertEmail,
  sendRecruiterComposedEmail,
  sendInterviewScheduledEmail,
};