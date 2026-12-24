const Application = require("../models/Application");
const Candidate = require("../models/Candidate");
const Job = require("../models/Job");
const User = require("../models/User");
const Company = require("../models/Company");
const ApplicationResume = require("../models/ApplicationResume");
const resumeService = require("./resumeService");
const applicationWorkflowService = require("./applicationWorkflowService");
const newApplicationAlertService = require("./newApplicationAlertService");

function isDuplicateApplicationError(error) {
  return error.name === "SequelizeUniqueConstraintError";
}

async function applyToJob(userId, jobId, options = {}) {
  const user = await User.findByPk(userId);

  if (!user || user.role !== "candidate") {
    const error = new Error("Candidate account was not found.");
    error.status = 404;
    throw error;
  }

  const candidate = await Candidate.findOne({
    where: { user_id: userId },
  });

  if (!candidate) {
    const error = new Error("Create your candidate profile before applying.");
    error.status = 400;
    throw error;
  }

  const job = await Job.findByPk(jobId);

  if (!job || job.status !== "active") {
    const error = new Error("This job is not available for applications.");
    error.status = 404;
    throw error;
  }

  const existingApplication = await Application.findOne({
    where: {
      job_id: job.id,
      candidate_id: candidate.id,
    },
  });

  // A candidate can apply again only after withdrawing the earlier application.
  if (existingApplication && existingApplication.status !== "withdrawn") {
    const error = new Error(
      "You have already applied to this job. Withdraw that application first if you want to apply again."
    );
    error.status = 409;
    throw error;
  }

  if (options.resumeFile) {
    resumeService.validateResumeFile(options.resumeFile);
  }

  const communicationConsent =
    options.communicationConsent === true ||
    options.communicationConsent === "true";
  const screeningDetails = {
    resumeProcessing: options.resumeFile
      ? {
          status: "processing",
          startedAt: new Date().toISOString(),
          extractedData: null,
          reviewReasons: [],
        }
      : {
          status: "manual_review",
          processedAt: new Date().toISOString(),
          extractedData: null,
          reviewReasons: ["No resume was attached to the application."],
        },
    communicationConsent: {
      recruitmentEmail: {
        granted: communicationConsent,
        recordedAt: new Date().toISOString(),
        source: "candidate_application",
        policyVersion: "recruitment-email-v1",
      },
    },
  };

  let application;
  if (existingApplication) {
    // Reuse the withdrawn row (job and candidate are unique together) and start it fresh.
    application = await existingApplication.update({
      status: "submitted",
      ai_score: null,
      screening_details: screeningDetails,
      shortlist_email_sent_at: null,
      shortlist_email_status: "not_sent",
    });
    if (!options.resumeFile) {
      await ApplicationResume.destroy({ where: { application_id: application.id } });
    }
  } else {
    try {
      application = await Application.create({
        job_id: job.id,
        candidate_id: candidate.id,
        company_id: job.company_id,
        status: "submitted",
        screening_details: screeningDetails,
      });
    } catch (error) {
      if (isDuplicateApplicationError(error)) {
        const duplicateError = new Error("You have already applied to this job.");
        duplicateError.status = 409;
        throw duplicateError;
      }
      throw error;
    }
  }

  newApplicationAlertService.queueHiringTeamAlert({ application, job, candidate });

  if (!options.resumeFile) return application;

  await saveApplicationResume(application.id, options.resumeFile);

  try {
    const resumeProcessing = await resumeService.processResumeFile(
      options.resumeFile,
      user.email
    );
    await application.update({
      screening_details: {
        ...screeningDetails,
        resumeProcessing,
      },
    });
    await fillProfileFromResume(candidate, resumeProcessing?.extractedData);
  } catch (error) {
    console.error(
      `Resume processing failed for application ${application.id} (status ${error.status || "unknown"}).`
    );
    await application.update({
      screening_details: {
        ...screeningDetails,
        resumeProcessing: {
          status: "manual_review",
          fileSha256: resumeService.validateResumeFile(options.resumeFile).sha256,
          processedAt: new Date().toISOString(),
          extractedData: null,
          reviewReasons: [
            "The resume could not be processed automatically; recruiter review is required.",
          ],
        },
      },
    });
  }

  return application;
}
// Fill only the empty profile fields with what the resume says, so HR sees
// skills and experience even when the candidate left their profile blank.
async function fillProfileFromResume(candidate, extracted) {
  if (!candidate || !extracted) return;
  try {
    const updates = {};
    const currentSkills = Array.isArray(candidate.skills) ? candidate.skills : [];
    if (!currentSkills.length && Array.isArray(extracted.skills) && extracted.skills.length) {
      updates.skills = extracted.skills.slice(0, 50);
    }
    if (!candidate.phone && extracted.phone) updates.phone = String(extracted.phone).slice(0, 30);
    if (Object.keys(updates).length && typeof candidate.update === "function") {
      await candidate.update(updates);
    }
  } catch (error) {
    console.error("Could not fill the candidate profile from the resume:", error.message);
  }
}

// Keep the uploaded file so the recruiter can download it later.
// A storage failure is logged but does not undo the application.
async function saveApplicationResume(applicationId, file) {
  try {
    const { sha256 } = resumeService.validateResumeFile(file);
    const safeName =
      String(file.originalname || "resume")
        .replace(/[\\/\r\n"]/g, "_")
        .slice(0, 255) || "resume";

    // A new application replaces any resume kept from a withdrawn one.
    await ApplicationResume.destroy({ where: { application_id: applicationId } });
    await ApplicationResume.create({
      application_id: applicationId,
      file_name: safeName,
      mime_type: String(file.mimetype || "application/octet-stream").slice(0, 120),
      size_bytes: file.size || file.buffer.length,
      sha256: sha256 || null,
      data: file.buffer,
    });
  } catch (error) {
    console.error(
      `Could not store the resume for application ${applicationId}:`,
      error.message
    );
  }
}

async function attachResumeInfo(applications) {
  const ids = applications.map((application) => application.id);
  if (!ids.length) return applications;

  const files = await ApplicationResume.findAll({
    where: { application_id: ids },
    attributes: ["application_id", "file_name", "mime_type", "size_bytes", "createdAt"],
  });
  const byApplication = new Map(files.map((file) => [file.application_id, file]));

  applications.forEach((application) => {
    const file = byApplication.get(application.id);
    application.setDataValue(
      "resume_file",
      file
        ? {
            fileName: file.file_name,
            mimeType: file.mime_type,
            sizeBytes: file.size_bytes,
            uploadedAt: file.createdAt,
          }
        : null
    );
  });

  return applications;
}

async function getApplicationResume(userId, applicationId) {
  const user = await User.findByPk(userId);

  if (!user || !user.company_id) {
    const error = new Error("Recruiter account must be linked to a company.");
    error.status = 403;
    throw error;
  }

  const application = await Application.findOne({
    where: { id: applicationId, company_id: user.company_id },
    attributes: ["id"],
  });

  if (!application) {
    const error = new Error("Application not found.");
    error.status = 404;
    throw error;
  }

  const file = await ApplicationResume.findOne({
    where: { application_id: application.id },
  });

  if (!file) {
    const error = new Error("No resume was attached to this application.");
    error.status = 404;
    throw error;
  }

  return file;
}

async function listCompanyApplications(userId) {
  const user = await User.findByPk(userId);

  if (!user || user.role !== "recruiter" || !user.company_id) {
    const error = new Error("Recruiter account must be linked to a company.");
    error.status = 403;
    throw error;
  }

  const applications = await Application.findAll({
    where: { company_id: user.company_id },
    include: [
      {
        model: Candidate,
        as: "candidate",
        attributes: [
  "id",
  "name",
  "email",
  "phone",
  "location",
  "experience",
  "current_role",
  "expected_salary",
  "resume_url",
  "skills",
],
      },
      {
        model: Job,
        as: "job",
        attributes: ["id", "title", "status"],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  return attachResumeInfo(applications);
}
async function updateApplicationStatus(userId, applicationId, status, notes) {
  const [result] = await applicationWorkflowService.updateApplicationDecisions(
    userId,
    [{ applicationId, status, notes }]
  );
  return result.application;
}
async function listMyApplications(userId) {
  const candidate = await Candidate.findOne({
    where: { user_id: userId },
  });

  if (!candidate) {
    const error = new Error("Create your candidate profile before viewing applications.");
    error.status = 404;
    throw error;
  }

  return Application.findAll({
    where: { candidate_id: candidate.id },
    include: [
      {
        model: Job,
        as: "job",
        attributes: ["id", "title", "location", "status"],
      },
      {
        model: Company,
        as: "company",
        attributes: ["id", "name", "location"],
      },
    ],
    order: [["created_at", "DESC"]],
  });
}
module.exports = {
  applyToJob,
  listCompanyApplications,
  updateApplicationStatus,
  listMyApplications,
  getApplicationResume,
};