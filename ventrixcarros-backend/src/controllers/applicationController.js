const applicationService = require("../services/applicationService");
const applicationWorkflowService = require("../services/applicationWorkflowService");

async function applyToJob(req, res, next) {
  try {
    const application = await applicationService.applyToJob(
      req.user.id,
      Number(req.params.jobId),
      {
        resumeFile: req.file,
        communicationConsent: req.body.communicationConsent,
      }
    );

    res.status(201).json({
      success: true,
      message: "Application submitted.",
      application,
    });
  } catch (error) {
    next(error);
  }
}
async function listCompanyApplications(req, res, next) {
  try {
    const applications = await applicationService.listCompanyApplications(req.user.id);

    res.json({
      success: true,
      applications,
    });
  } catch (error) {
    next(error);
  }
}
async function downloadApplicationResume(req, res, next) {
  try {
    const applicationId = Number(req.params.applicationId);
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({ success: false, message: "A valid application is required." });
    }

    const file = await applicationService.getApplicationResume(req.user.id, applicationId);
    const asciiName = file.file_name.replace(/[^\x20-\x7e]/g, "_");

    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Length", String(file.data.length));
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.file_name)}`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    return res.send(file.data);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
}
async function updateApplicationStatus(req, res, next) {
  try {
    const application = await applicationService.updateApplicationStatus(
      req.user.id,
      Number(req.params.applicationId),
      req.body.status,
      req.body.notes
    );

    res.json({
      success: true,
      message: "Application updated.",
      application,
    });
  } catch (error) {
    next(error);
  }
}

async function updateApplicationDecisions(req, res, next) {
  try {
    const results = await applicationWorkflowService.updateApplicationDecisions(
      req.user.id,
      req.body.decisions
    );

    res.json({
      success: true,
      results: results.map((result) => ({
        application: result.application,
        emailEvent: result.emailEvent,
      })),
    });
  } catch (error) {
    next(error);
  }
}

async function retryApplicationEmailEvent(req, res, next) {
  try {
    const emailEvent = await applicationWorkflowService.retryApplicationEmailEvent(
      req.user.id,
      Number(req.params.eventId)
    );
    if (emailEvent.status === "blocked") {
      return res.status(409).json({
        success: false,
        message: emailEvent.reason || "Email retry was blocked.",
        emailEvent,
      });
    }
    res.status(202).json({
      success: true,
      message: "Email retry queued. Delivery will be attempted by the background worker.",
      emailEvent,
    });
  } catch (error) {
    next(error);
  }
}

async function generateRejectionEmailDraft(req, res, next) {
  try {
    const draft = await applicationWorkflowService.generateRejectionEmailDraft(
      req.user.id,
      Number(req.params.applicationId)
    );
    res.json({ success: true, draft });
  } catch (error) {
    next(error);
  }
}

async function queueRejectionEmail(req, res, next) {
  try {
    const emailEvent = await applicationWorkflowService.queueRejectionEmail(
      req.user.id,
      Number(req.params.applicationId),
      {
        subject: req.body.subject,
        body: req.body.body,
      }
    );
    res.status(emailEvent.status === "queued" ? 202 : 200).json({
      success: true,
      message:
        emailEvent.status === "queued"
          ? "Rejection email queued for delivery."
          : `Rejection email status: ${emailEvent.status}.`,
      emailEvent,
    });
  } catch (error) {
    next(error);
  }
}

async function listMyApplications(req, res, next) {
  try {
    const applications = await applicationService.listMyApplications(req.user.id);

    res.json({
      success: true,
      applications,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  applyToJob,
  listCompanyApplications,
  downloadApplicationResume,
  updateApplicationStatus,
  updateApplicationDecisions,
  retryApplicationEmailEvent,
  generateRejectionEmailDraft,
  queueRejectionEmail,
  listMyApplications,
};