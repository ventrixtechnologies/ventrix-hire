const { Op } = require("sequelize");

const sequelize = require("../config/database");
const Company = require("../models/Company");
const User = require("../models/User");
const Subscription = require("../models/Subscription");
const CompanyVerification = require("../models/CompanyVerification");
const emailService = require("./emailService");
const { STATES, stateName, checkGstin, checkUdyam } = require("../utils/companyIdentifiers");

function serviceError(message, status, code) {
  const error = new Error(message);
  error.status = status;
  if (code) error.code = code;
  return error;
}

async function companyForUser(userId) {
  const user = await User.findByPk(userId, {
    attributes: ["id", "email", "name", "role", "company_id"],
  });
  if (!user || !user.company_id) {
    throw serviceError("Your account is not linked to a company.", 403);
  }
  const company = await Company.findByPk(user.company_id, {
    attributes: ["id", "name", "email", "logo_data"],
  });
  if (!company) {
    throw serviceError("Your company was not found.", 404);
  }
  return { user, company };
}

const LOGO_MAX_CHARS = 350000; // about 250 KB of image, same limit as the company profile
const LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const LOGO_MAGIC = {
  png: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
};

// Accepts a PNG, JPG or WebP data URL and checks the file really is that image type.
function cleanLogo(value) {
  const text = String(value || "").trim();
  if (!text) return null;
  if (text.length > LOGO_MAX_CHARS) {
    throw serviceError("The logo must be smaller than 250 KB.", 400, "LOGO_TOO_LARGE");
  }
  const match = text.match(LOGO_PATTERN);
  const bytes = match ? Buffer.from(match[2], "base64") : null;
  if (!match || bytes.length < 12 || !LOGO_MAGIC[match[1]](bytes)) {
    throw serviceError("Upload the logo as a PNG, JPG or WebP image.", 400, "LOGO_INVALID");
  }
  return text;
}

function publicView(record) {
  if (!record) return { status: "not_submitted" };
  return {
    status: record.status,
    method: record.method,
    stateCode: record.state_code,
    stateName: stateName(record.state_code),
    gstin: record.gstin,
    udyamNumber: record.udyam_number,
    note: record.status === "rejected" ? record.note : null,
    submittedAt: record.updatedAt,
  };
}

// A company can pay once its verification is approved. Companies with a running
// subscription (for example free access given by an admin) are always allowed.
async function isCompanyVerified(companyId) {
  const record = await CompanyVerification.findOne({ where: { company_id: companyId } });
  if (record?.status === "approved") return true;

  const now = new Date();
  const running = await Subscription.count({
    where: {
      company_id: companyId,
      status: "active",
      ends_at: { [Op.gt]: now },
    },
  });
  return running > 0;
}

async function getStatus(userId) {
  const { company } = await companyForUser(userId);
  const record = await CompanyVerification.findOne({ where: { company_id: company.id } });
  const verified = await isCompanyVerified(company.id);
  return {
    companyName: company.name,
    logo: company.logo_data || null,
    verified,
    ...publicView(record),
    ...(verified && (!record || record.status !== "approved") ? { status: "approved" } : {}),
    states: STATES.map(({ code, name }) => ({ code, name })),
  };
}

async function notify(email, payload) {
  try {
    await emailService.sendCompanyVerificationEmail(email, payload);
  } catch (error) {
    console.error("Company verification email failed:", error.message);
  }
}

async function submit(userId, { stateCode, gstin, udyamNumber, logoData }) {
  const { user, company } = await companyForUser(userId);

  if (user.role !== "recruiter") {
    throw serviceError("Only the company's recruiter account can verify the company.", 403);
  }

  const code = String(stateCode || "").trim();
  if (!stateName(code)) {
    throw serviceError("Select the state where your company is registered.", 400);
  }

  const existing = await CompanyVerification.findOne({ where: { company_id: company.id } });
  if (existing?.status === "approved") {
    return { ...publicView(existing), verified: true };
  }
  // While a Udyam review is pending the company may still switch to a GSTIN,
  // which is checked straight away.
  if (existing?.status === "pending" && String(gstin || "").trim() === "") {
    throw serviceError(
      "Your details are already being reviewed. We'll email you when it's done.",
      409
    );
  }

  // A logo is required. A new upload replaces the one on the company profile.
  const newLogo = cleanLogo(logoData);
  if (!newLogo && !company.logo_data) {
    throw serviceError("Upload your company logo to continue.", 400, "LOGO_REQUIRED");
  }

  const hasGstin = String(gstin || "").trim() !== "";
  const hasUdyam = String(udyamNumber || "").trim() !== "";
  if (!hasGstin && !hasUdyam) {
    throw serviceError("Enter your company's GSTIN, or its Udyam number if it has no GST.", 400);
  }

  let values;
  if (hasGstin) {
    const result = checkGstin(gstin, code);
    if (!result.ok) {
      throw serviceError(result.errors.join(" "), 400, "GSTIN_INVALID");
    }
    // A GSTIN that passes the format, check-digit and state checks is approved
    // straight away. GSTINs can't be reused across companies here.
    const taken = await CompanyVerification.findOne({
      where: { gstin: result.value, company_id: { [Op.ne]: company.id } },
    });
    if (taken) {
      throw serviceError(
        "This GSTIN is already used by another company on VentrixHire. Contact support if this is a mistake.",
        409
      );
    }
    values = {
      method: "gstin",
      status: "approved",
      gstin: result.value,
      udyam_number: null,
      checks: { gstin: result.details, automatic: true },
      reviewed_by: "Automatic GSTIN check",
      reviewed_at: new Date(),
    };
  } else {
    const result = checkUdyam(udyamNumber, code);
    if (!result.ok) {
      throw serviceError(result.errors.join(" "), 400, "UDYAM_INVALID");
    }
    values = {
      method: "udyam",
      status: "pending",
      gstin: null,
      udyam_number: result.value,
      checks: { udyam: result.details, automatic: false },
      reviewed_by: null,
      reviewed_at: null,
    };
  }

  const payload = {
    company_id: company.id,
    state_code: code,
    note: null,
    submitted_by: user.id,
    ...values,
  };
  if (newLogo) {
    await company.update({ logo_data: newLogo });
  }
  const record = existing ? await existing.update(payload) : await CompanyVerification.create(payload);

  if (record.status === "pending") {
    await notify(user.email, { companyName: company.name, status: "pending" });
    const alertTo = String(process.env.VERIFICATION_ALERT_EMAIL || "").trim();
    if (alertTo) {
      emailService
        .sendVerificationReviewAlert(alertTo, {
          companyName: company.name,
          udyamNumber: record.udyam_number,
          stateName: stateName(code),
        })
        .catch((error) => console.error("Verification alert email failed:", error.message));
    }
  }

  return { ...publicView(record), verified: record.status === "approved" };
}

// ---------- Admin panel ----------

async function listForAdmin({ status } = {}) {
  const where = {};
  if (["pending", "approved", "rejected"].includes(status)) where.status = status;
  else where.method = { [Op.ne]: "legacy" };

  const records = await CompanyVerification.findAll({
    where,
    order: [["updated_at", "DESC"]],
    limit: 100,
  });
  const companies = await Company.findAll({
    where: { id: records.map((r) => r.company_id) },
    attributes: ["id", "name", "email", "website", "location", "logo_data"],
  });
  const users = await User.findAll({
    where: { id: records.map((r) => r.submitted_by).filter(Boolean) },
    attributes: ["id", "name", "email"],
  });
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const userById = new Map(users.map((u) => [u.id, u]));

  return records.map((r) => {
    const c = companyById.get(r.company_id);
    const u = userById.get(r.submitted_by);
    return {
      companyId: r.company_id,
      companyName: c?.name || "",
      companyEmail: c?.email || "",
      website: c?.website || "",
      location: c?.location || "",
      logo: c?.logo_data || null,
      hrName: u?.name || "",
      hrEmail: u?.email || "",
      stateCode: r.state_code,
      stateName: stateName(r.state_code),
      gstin: r.gstin,
      udyamNumber: r.udyam_number,
      method: r.method,
      status: r.status,
      checks: r.checks,
      note: r.note,
      reviewedBy: r.reviewed_by,
      reviewedAt: r.reviewed_at,
      submittedAt: r.updatedAt,
    };
  });
}

async function review(companyId, { status, note }, actor) {
  if (!["approved", "rejected"].includes(status)) {
    throw serviceError("Status must be approved or rejected.", 400);
  }
  const cleanNote = String(note || "").trim().slice(0, 500);
  if (status === "rejected" && !cleanNote) {
    throw serviceError("Add a short reason so the company knows what to fix.", 400);
  }

  const record = await CompanyVerification.findOne({ where: { company_id: companyId } });
  if (!record) throw serviceError("This company has no verification request.", 404);

  await record.update({
    status,
    method: record.method === "legacy" ? "admin" : record.method,
    note: status === "rejected" ? cleanNote : null,
    reviewed_by: String(actor || "Admin").slice(0, 120),
    reviewed_at: new Date(),
  });

  const company = await Company.findByPk(companyId, { attributes: ["name"] });
  const submitter = record.submitted_by
    ? await User.findByPk(record.submitted_by, { attributes: ["email"] })
    : null;
  if (submitter?.email) {
    await notify(submitter.email, { companyName: company?.name, status, note: cleanNote });
  }

  return { companyId, status: record.status, note: record.note };
}

// Runs once, on the first start after this feature ships (when the table is new):
// every company that already exists is marked approved so nobody gets locked out.
async function approveExistingCompanies() {
  const companies = await Company.findAll({ attributes: ["id"] });
  if (companies.length === 0) return 0;
  await sequelize.transaction(async (transaction) => {
    await CompanyVerification.bulkCreate(
      companies.map((c) => ({
        company_id: c.id,
        method: "legacy",
        status: "approved",
        reviewed_by: "Existing company",
        reviewed_at: new Date(),
      })),
      { transaction, ignoreDuplicates: true }
    );
  });
  return companies.length;
}

module.exports = {
  getStatus,
  submit,
  isCompanyVerified,
  listForAdmin,
  review,
  approveExistingCompanies,
  cleanLogo,
};
