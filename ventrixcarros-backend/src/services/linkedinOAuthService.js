// LinkedIn sign-in using "Sign In with LinkedIn using OpenID Connect".
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const AUTHORIZE_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const USERINFO_URL = "https://api.linkedin.com/v2/userinfo";

function getOAuthConfig() {
  const { LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_CALLBACK_URL, JWT_SECRET } =
    process.env;

  if (!LINKEDIN_CLIENT_ID || !LINKEDIN_CLIENT_SECRET || !LINKEDIN_CALLBACK_URL || !JWT_SECRET) {
    const error = new Error(
      "LinkedIn sign-in is not configured. Set LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_CALLBACK_URL, and JWT_SECRET."
    );
    error.status = 503;
    throw error;
  }

  return {
    clientId: LINKEDIN_CLIENT_ID,
    clientSecret: LINKEDIN_CLIENT_SECRET,
    callbackUrl: LINKEDIN_CALLBACK_URL,
  };
}

function createAuthorizationRequest(intent, companyName) {
  const config = getOAuthConfig();
  const state = jwt.sign(
    {
      nonce: crypto.randomBytes(32).toString("base64url"),
      provider: "linkedin",
      intent,
      companyName: companyName || "",
    },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );

  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    state,
    scope: "openid profile email",
  });

  return { state, url: `${AUTHORIZE_URL}?${params.toString()}` };
}

function validateState(state, cookieState) {
  const invalid = () => {
    const error = new Error("LinkedIn sign-in state is invalid or expired.");
    error.status = 400;
    return error;
  };

  if (
    typeof state !== "string" ||
    typeof cookieState !== "string" ||
    state.length !== cookieState.length ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(cookieState))
  ) {
    throw invalid();
  }

  try {
    const context = jwt.verify(state, process.env.JWT_SECRET);
    if (
      !context.nonce ||
      context.provider !== "linkedin" ||
      !["signup", "login"].includes(context.intent)
    ) {
      throw new Error("Invalid OAuth state.");
    }
    return context;
  } catch (cause) {
    const error = invalid();
    error.cause = cause;
    throw error;
  }
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function verifyLinkedInCode(code) {
  const config = getOAuthConfig();

  const tokenResponse = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.callbackUrl,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const tokens = await readJson(tokenResponse);

  if (!tokenResponse.ok || !tokens.access_token) {
    const error = new Error("LinkedIn sign-in could not be completed. Please try again.");
    error.status = 401;
    throw error;
  }

  const profileResponse = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
    signal: AbortSignal.timeout(15000),
  });
  const profile = await readJson(profileResponse);

  const emailVerified =
    profile.email_verified === true || profile.email_verified === "true";
  const name =
    profile.name ||
    [profile.given_name, profile.family_name].filter(Boolean).join(" ");

  if (!profileResponse.ok || !profile.email || !emailVerified || !name) {
    const error = new Error(
      "LinkedIn must provide a verified email address and account name."
    );
    error.status = 401;
    throw error;
  }

  return { email: profile.email, name };
}

module.exports = {
  createAuthorizationRequest,
  validateState,
  verifyLinkedInCode,
};
