const Application = require("../models/Application");
const Candidate = require("../models/Candidate");
const Job = require("../models/Job");
const Shortlist = require("../models/Shortlist");
const User = require("../models/User");
const applicationWorkflowService = require("./applicationWorkflowService");

async function performAddToShortlist(userId, jobId, candidateId) {
  const result = await applicationWorkflowService.approveApplicationForShortlist(
    userId,
    jobId,
    candidateId
  );
  const event = result.emailEvent;
  return {
    entry: result.shortlistEntry,
    emailSent: event?.status === "sent",
    alreadyNotified: event?.status === "sent",
    emailStatus: event?.status || "not_applicable",
    emailEventId: event?.id || null,
  };
}

async function addToShortlist(userId, jobId, candidateId) {
  return performAddToShortlist(userId, jobId, candidateId);
}

// An application can be marked "shortlisted" without a shortlist row (older
// data, or a status set before the shortlist table existed). Add the missing
// rows so the Shortlisted page, the dashboard and the pipeline all agree.
async function addMissingShortlistEntries(user) {
  const applications = await Application.findAll({
    where: { company_id: user.company_id, status: "shortlisted" },
    attributes: ["candidate_id", "job_id"],
  });

  for (const application of applications) {
    await Shortlist.findOrCreate({
      where: {
        candidate_id: application.candidate_id,
        job_id: application.job_id,
        company_id: user.company_id,
      },
      defaults: {
        candidate_id: application.candidate_id,
        job_id: application.job_id,
        company_id: user.company_id,
        added_by: user.id,
      },
    });
  }
}

async function listShortlist(userId) {
  const user = await User.findByPk(userId);

  if (!user || user.role !== "recruiter" || !user.company_id) {
    const error = new Error("Recruiter account must be linked to a company.");
    error.status = 403;
    throw error;
  }

  await addMissingShortlistEntries(user);

  return Shortlist.findAll({
    where: { company_id: user.company_id },
    include: [
      { model: Candidate, as: "candidate", attributes: ["id", "name", "email", "skills"] },
      { model: Job, as: "job", attributes: ["id", "title", "status"] },
    ],
    order: [["created_at", "DESC"]],
  });
}

module.exports = { addToShortlist, listShortlist };