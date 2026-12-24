// Emails the company's hiring team when a candidate applies to one of its jobs,
// including applications that come in from the Ventrix job portal.
const { Op } = require("sequelize");
const User = require("../models/User");
const Company = require("../models/Company");
const emailService = require("./emailService");

const TEAM_ROLES = ["recruiter", "company_admin"];

function applicationsPageUrl() {
  const frontendUrl = String(process.env.FRONTEND_URL || "").split(",")[0].trim();
  if (!frontendUrl) return null;
  try {
    return new URL("/applications", new URL(frontendUrl).origin).toString();
  } catch {
    return null;
  }
}

async function notifyHiringTeam({ application, job, candidate }) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return 0;
  if (!application || !job?.company_id) return 0;

  const [team, company] = await Promise.all([
    User.findAll({
      where: { company_id: job.company_id, role: { [Op.in]: TEAM_ROLES } },
      attributes: ["id", "name", "email"],
    }),
    Company.findByPk(job.company_id, { attributes: ["id", "name"] }),
  ]);

  const emails = [
    ...new Set(
      team
        .map((member) => String(member.email || "").trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ),
  ];

  let sent = 0;
  for (const email of emails) {
    try {
      await emailService.sendNewApplicationAlertEmail({
        email,
        companyName: company?.name || "your company",
        jobTitle: job.title || "your job",
        candidateName: candidate?.name || "A candidate",
        candidateEmail: candidate?.email || "",
        reviewUrl: applicationsPageUrl(),
        // One email per application per person, even if the request is retried.
        idempotencyKey: `new-application-${application.id}-${email}`,
      });
      sent += 1;
    } catch (error) {
      console.error(
        `New application alert for application ${application.id} could not be sent:`,
        error.message
      );
    }
  }
  return sent;
}

// Runs after the response so a slow email never delays the application.
function queueHiringTeamAlert(details) {
  setImmediate(() => {
    notifyHiringTeam(details).catch((error) =>
      console.error("New application alert failed:", error.message)
    );
  });
}

module.exports = { notifyHiringTeam, queueHiringTeamAlert };
