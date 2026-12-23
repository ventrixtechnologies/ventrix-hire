const authService = require("../services/authService");
const accountExportService = require("../services/accountExportService");
const googleOAuthService = require("../services/googleOAuthService");
const linkedinOAuthService = require("../services/linkedinOAuthService");

function getFrontendPage(page, fragmentParams) {
  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    const error = new Error("FRONTEND_URL is missing from the backend environment.");
    error.status = 503;
    throw error;
  }

  const frontendOrigin = new URL(frontendUrl).origin;
  const pagePath = (process.env.FRONTEND_PAGE_PATH || "")
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const baseUrl = new URL(pagePath ? `${pagePath}/` : "/", `${frontendOrigin}/`);
  const destination = new URL(page, baseUrl);
  destination.hash = new URLSearchParams(fragmentParams).toString();
  return destination.toString();
}

// The React app uses routes such as /login; the older HTML app uses login.html.
function usesHtmlPages() {
  const app = String(process.env.FRONTEND_APP || "").toLowerCase();
  if (app) return app === "html";
  return Boolean(process.env.FRONTEND_PAGE_PATH);
}

function pageFor(name) {
  return usesHtmlPages() ? `${name}.html` : name;
}

function destinationFor(name) {
  return usesHtmlPages() ? `${name}.html` : `/${name}`;
}

// Google and LinkedIn share one flow; only the provider service differs.
const OAUTH_PROVIDERS = {
  google: {
    label: "Google",
    cookie: "ventrix_google_oauth_state",
    callbackPath: "/api/auth/google/callback",
    service: googleOAuthService,
    verify: (code) => googleOAuthService.verifyGoogleCode(code),
  },
  linkedin: {
    label: "LinkedIn",
    cookie: "ventrix_linkedin_oauth_state",
    callbackPath: "/api/auth/linkedin/callback",
    service: linkedinOAuthService,
    verify: (code) => linkedinOAuthService.verifyLinkedInCode(code),
  },
};

// The fragment keys keep the google_ prefix because the frontends already read them.
function redirectOAuthError(res, page, message) {
  try {
    res.redirect(getFrontendPage(page, { google_error: message }));
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message,
    });
  }
}

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : "";
}

function setOAuthStateCookie(res, req, provider, state) {
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.setHeader(
    "Set-Cookie",
    `${provider.cookie}=${encodeURIComponent(state)}; Path=${provider.callbackPath}; HttpOnly; SameSite=Lax; Max-Age=600${secure ? "; Secure" : ""}`
  );
}

function clearOAuthStateCookie(res, req, provider) {
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.setHeader(
    "Set-Cookie",
    `${provider.cookie}=; Path=${provider.callbackPath}; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`
  );
}

function beginOAuth(providerKey) {
  const provider = OAUTH_PROVIDERS[providerKey];

  return function beginProviderAuth(req, res) {
    const intent = req.query.intent === "signup" ? "signup" : "login";
    const page = pageFor(intent);
    const companyName =
      typeof req.query.companyName === "string"
        ? req.query.companyName.trim().slice(0, 150)
        : "";

    try {
      const authorization = provider.service.createAuthorizationRequest(
        intent,
        companyName
      );
      setOAuthStateCookie(res, req, provider, authorization.state);
      res.redirect(authorization.url);
    } catch (error) {
      redirectOAuthError(res, page, error.message);
    }
  };
}

function completeOAuth(providerKey) {
  const provider = OAUTH_PROVIDERS[providerKey];

  return async function completeProviderAuth(req, res) {
    clearOAuthStateCookie(res, req, provider);
    let page = pageFor("signup");

    try {
      const state = String(req.query.state || "");
      const stateCookie = readCookie(req, provider.cookie);
      const context = provider.service.validateState(state, stateCookie);
      page = pageFor(context.intent === "signup" ? "signup" : "login");

      if (req.query.error) {
        throw new Error(`${provider.label} sign-in was cancelled or denied.`);
      }

      const code = String(req.query.code || "");
      if (!code) {
        const error = new Error(`${provider.label} did not return an authorization code.`);
        error.status = 401;
        throw error;
      }

      const profile = await provider.verify(code);
      const result = await authService.loginWithGoogle({
        ...profile,
        intent: context.intent,
        companyName: context.companyName,
        providerLabel: provider.label,
      });

      const destination = result.isNewUser
        ? destinationFor("company-profile")
        : result.user.role === "admin"
          ? destinationFor("admin-dashboard")
          : result.user.role === "telecaller"
            ? destinationFor("telecaller-support")
            : destinationFor("dashboard");

      res.redirect(
        getFrontendPage(page, {
          google_token: result.token,
          google_user: JSON.stringify(result.user),
          google_next: destination,
        })
      );
    } catch (error) {
      redirectOAuthError(
        res,
        page,
        error.message || `${provider.label} sign-in could not be completed.`
      );
    }
  };
}

const beginGoogleAuth = beginOAuth("google");
const completeGoogleAuth = completeOAuth("google");
const beginLinkedInAuth = beginOAuth("linkedin");
const completeLinkedInAuth = completeOAuth("linkedin");

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);

    res.status(201).json({
      success: true,
      message: result.message,
      otpRequired: result.otpRequired,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

async function resendSignupOtp(req, res, next) {
  try {
    const result = await authService.resendSignupOtp(req.body);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.json({
      success: true,
      message: "Login successful.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function verifyOtp(req, res) {
  try {
    const result = await authService.verifyLoginOtp(req.body);

    res.json({
      success: true,
      message: result.paymentToken
        ? "Email verified. Continue to payment."
        : "Login successful.",
      ...result,
    });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 500;

    res.status(status).json({
      success: false,
      message:
        status < 500
          ? error.message
          : "Could not verify the code. Please try again.",
    });
  }
}

async function currentUser(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account was not found.",
      });
    }

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
}

async function exportAccountData(req, res, next) {
  try {
    const data = await accountExportService.exportAccountData(req.user.id);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  getFrontendPage,
  beginGoogleAuth,
  completeGoogleAuth,
  beginLinkedInAuth,
  completeLinkedInAuth,
  resendSignupOtp,
  login,
  forgotPassword,
  resetPassword,
  verifyOtp,
  currentUser,
  exportAccountData,
};