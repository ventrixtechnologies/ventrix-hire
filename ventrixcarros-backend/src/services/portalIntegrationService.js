const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const Application = require("../models/Application");
const Candidate = require("../models/Candidate");
const Company = require("../models/Company");
const Job = require("../models/Job");
const User = require("../models/User");
const Interview = require("../models/Interview");
const applicationService = require("./applicationService");

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function cleanText(value, max) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

// Skills arrive as a JSON array string (multipart form) or a comma list.
function parseSkills(value) {
  let list = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      list = value.split(",");
    }
  }
  if (!Array.isArray(list)) return [];
  return [
    ...new Set(
      list
        .filter((skill) => typeof skill === "string")
        .map((skill) => skill.trim().slice(0, 100))
        .filter(Boolean)
    ),
  ].slice(0, 50);
}

function normalizeEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError("A valid candidate email is required.", 400);
  }
  return email;
}

// Jobs the portal should show. Closed and draft jobs are included with their
// status so the portal can hide jobs that are no longer open.
// Short fingerprint of a logo, added to its URL so a changed logo is fetched again.
function logoVersion(logoData) {
  if (!logoData) return null;
  return crypto.createHash("sha1").update(String(logoData)).digest("hex").slice(0, 10);
}

async function listJobsForPortal() {
  const jobs = await Job.findAll({
    include: [
      {
        model: Company,
        as: "company",
        attributes: ["id", "name", "location", "website", "industry", "logo_data"],
      },
    ],
    order: [["updated_at", "DESC"]],
  });

  return jobs.map((job) => ({
    id: job.id,
    title: job.title,
    department: job.department,
    description: job.description,
    location: job.location,
    jobType: job.job_type,
    experienceRequired: job.experience_required,
    salaryRange: job.salary_range,
    numberOfVacancies: job.number_of_vacancies,
    skills: Array.isArray(job.skills) ? job.skills : [],
    qualification: job.qualification,
    status: job.status,
    createdAt: job.created_at || job.createdAt,
    updatedAt: job.updated_at || job.updatedAt,
    company: job.company
      ? {
          id: job.company.id,
          name: job.company.name,
          location: job.company.location,
          website: job.company.website,
          industry: job.company.industry,
          // Path of the public logo image on this server, or null.
          logoPath: job.company.logo_data
            ? `/api/public/companies/${job.company.id}/logo?v=${logoVersion(job.company.logo_data)}`
            : null,
        }
      : null,
  }));
}

// Finds the Hire candidate account for a portal job seeker, or creates one.
// The account gets a random password: the person signs in on the portal, not here.
async function findOrCreateCandidate(details) {
  const email = normalizeEmail(details.email);
  const name = cleanText(details.name, 120) || email.split("@")[0];

  let user = await User.findOne({ where: { email } });

  if (user && user.role !== "candidate") {
    throw httpError(
      "This email belongs to a company account on Ventrix Hire and cannot apply as a candidate.",
      409
    );
  }

  if (!user) {
    const randomPassword = crypto.randomBytes(32).toString("hex");
    user = await User.create({
      name,
      email,
      password_hash: await bcrypt.hash(randomPassword, 10),
      role: "candidate",
    });
  }

  const profileFields = {
    name,
    email,
    phone: cleanText(details.phone, 30),
    location: cleanText(details.location, 120),
    experience: cleanText(details.experience, 100),
    current_role: cleanText(details.currentRole, 120),
  };

  const skills = parseSkills(details.skills);

  const [candidate, created] = await Candidate.findOrCreate({
    where: { user_id: user.id },
    defaults: { user_id: user.id, skills, ...profileFields },
  });

  if (!created) {
    // Only fill in fields the portal sent; keep anything else already saved.
    const updates = {};
    for (const [key, value] of Object.entries(profileFields)) {
      if (value) updates[key] = value;
    }
    if (skills.length) updates.skills = skills;
    if (Object.keys(updates).length) await candidate.update(updates);
  }

  return user;
}

async function submitPortalApplication(details, resumeFile) {
  const jobId = Number(details.jobId);
  if (!Number.isInteger(jobId) || jobId < 1) {
    throw httpError("A valid Hire job ID is required.", 400);
  }

  const user = await findOrCreateCandidate(details);

  try {
    const application = await applicationService.applyToJob(user.id, jobId, {
      resumeFile,
      communicationConsent: details.communicationConsent,
    });
    return { application, duplicate: false };
  } catch (error) {
    if (error.status !== 409) throw error;

    // Already applied: return the existing application so the portal can link it.
    const candidate = await Candidate.findOne({ where: { user_id: user.id } });
    const existing = await Application.findOne({
      where: { job_id: jobId, candidate_id: candidate.id },
    });
    if (!existing) throw error;
    return { application: existing, duplicate: true };
  }
}

// Email types Hire has already queued or sent to the candidate for a status,
// so the portal does not send the same news twice.
const HIRE_EMAIL_STATUSES = new Set(["queued", "sending", "sent"]);

function hireEmailsFor(application) {
  const notifications = application.screening_details?.emailNotifications;
  if (!notifications || typeof notifications !== "object") return [];
  return Object.entries(notifications)
    .filter(([, event]) => HIRE_EMAIL_STATUSES.has(event?.status))
    .map(([type]) => type);
}

function interviewSummary(interview) {
  if (!interview) return null;
  return {
    id: interview.id,
    date: interview.interview_date,
    time: String(interview.interview_time || "").slice(0, 5),
    mode: interview.mode,
    meetingLink: interview.meeting_link || null,
    status: interview.status,
  };
}

async function getApplicationStatuses(ids) {
  if (!ids.length) return [];

  const [applications, interviews] = await Promise.all([
    Application.findAll({
      where: { id: { [Op.in]: ids } },
      attributes: ["id", "status", "updated_at", "screening_details"],
    }),
    Interview.findAll({
      where: { application_id: { [Op.in]: ids } },
      attributes: [
        "id",
        "application_id",
        "interview_date",
        "interview_time",
        "mode",
        "meeting_link",
        "status",
      ],
      order: [["id", "DESC"]],
    }),
  ]);

  // The newest interview for each application.
  const latestInterview = new Map();
  for (const interview of interviews) {
    if (!latestInterview.has(interview.application_id)) {
      latestInterview.set(interview.application_id, interview);
    }
  }

  return applications.map((application) => ({
    id: application.id,
    status: application.status,
    updatedAt: application.updated_at || application.updatedAt,
    hireEmails: hireEmailsFor(application),
    interview: interviewSummary(latestInterview.get(application.id)),
  }));
}

async function withdrawPortalApplication(applicationId, email) {
  const normalizedEmail = normalizeEmail(email);
  const application = await Application.findByPk(applicationId, {
    include: [{ model: Candidate, as: "candidate", attributes: ["user_id"] }],
  });

  if (!application) throw httpError("Application not found.", 404);

  const user = await User.findByPk(application.candidate?.user_id);
  if (!user || user.email.toLowerCase() !== normalizedEmail) {
    throw httpError("Application not found.", 404);
  }

  if (["hired", "rejected"].includes(application.status)) {
    throw httpError("This application cannot be withdrawn in its current status.", 400);
  }

  if (application.status !== "withdrawn") {
    await application.update({ status: "withdrawn" });
  }

  return application;
}

module.exports = {
  listJobsForPortal,
  submitPortalApplication,
  getApplicationStatuses,
  withdrawPortalApplication,
};
