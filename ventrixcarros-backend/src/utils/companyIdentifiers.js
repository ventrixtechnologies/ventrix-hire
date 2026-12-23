// Free, offline checks for Indian company identifiers: GSTIN and Udyam (MSME) numbers.
// They catch typos and made-up numbers. They can't tell whether a registration is
// still active; that needs the GST or Udyam portal (done by an admin) or a paid API.

// GST state codes. The first two digits of every GSTIN are one of these.
const STATES = [
  ["01", "Jammu and Kashmir", ["JK"]],
  ["02", "Himachal Pradesh", ["HP"]],
  ["03", "Punjab", ["PB"]],
  ["04", "Chandigarh", ["CH"]],
  ["05", "Uttarakhand", ["UK", "UT"]],
  ["06", "Haryana", ["HR"]],
  ["07", "Delhi", ["DL"]],
  ["08", "Rajasthan", ["RJ"]],
  ["09", "Uttar Pradesh", ["UP"]],
  ["10", "Bihar", ["BR"]],
  ["11", "Sikkim", ["SK"]],
  ["12", "Arunachal Pradesh", ["AR"]],
  ["13", "Nagaland", ["NL"]],
  ["14", "Manipur", ["MN"]],
  ["15", "Mizoram", ["MZ"]],
  ["16", "Tripura", ["TR"]],
  ["17", "Meghalaya", ["ML"]],
  ["18", "Assam", ["AS"]],
  ["19", "West Bengal", ["WB"]],
  ["20", "Jharkhand", ["JH"]],
  ["21", "Odisha", ["OD", "OR"]],
  ["22", "Chhattisgarh", ["CG", "CT"]],
  ["23", "Madhya Pradesh", ["MP"]],
  ["24", "Gujarat", ["GJ"]],
  ["26", "Dadra and Nagar Haveli and Daman and Diu", ["DH", "DN", "DD"]],
  ["27", "Maharashtra", ["MH"]],
  ["29", "Karnataka", ["KA"]],
  ["30", "Goa", ["GA"]],
  ["31", "Lakshadweep", ["LD"]],
  ["32", "Kerala", ["KL"]],
  ["33", "Tamil Nadu", ["TN"]],
  ["34", "Puducherry", ["PY"]],
  ["35", "Andaman and Nicobar Islands", ["AN"]],
  ["36", "Telangana", ["TS", "TG"]],
  ["37", "Andhra Pradesh", ["AP"]],
  ["38", "Ladakh", ["LA"]],
].map(([code, name, letters]) => ({ code, name, letters }));

const STATE_BY_CODE = new Map(STATES.map((s) => [s.code, s]));
const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const UDYAM_PATTERN = /^UDYAM-([A-Z]{2})-(\d{2})-(\d{7})$/;

// What the 4th letter of a PAN says about the holder.
const PAN_HOLDER = {
  C: "Company",
  F: "Firm / LLP",
  P: "Individual (proprietor)",
  H: "Hindu Undivided Family",
  A: "Association of Persons",
  T: "Trust",
  B: "Body of Individuals",
  L: "Local authority",
  J: "Artificial juridical person",
  G: "Government",
};

function clean(value) {
  return String(value || "").toUpperCase().replace(/\s+/g, "").trim();
}

function stateName(code) {
  return STATE_BY_CODE.get(String(code || ""))?.name || null;
}

function gstinCheckDigit(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const product = CHARS.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36];
}

// Returns { ok, value, errors[], details } where details holds what we could read.
function checkGstin(input, stateCode) {
  const value = clean(input);
  const errors = [];

  if (!GSTIN_PATTERN.test(value)) {
    return {
      ok: false,
      value,
      errors: ["The GSTIN should be 15 characters, like 33ABCDE1234F1Z5."],
      details: {},
    };
  }

  const gstState = value.slice(0, 2);
  const pan = value.slice(2, 12);
  const details = {
    stateCode: gstState,
    stateName: stateName(gstState),
    pan,
    panHolder: PAN_HOLDER[pan[3]] || "Unknown",
  };

  if (!details.stateName) {
    errors.push(`The GSTIN starts with ${gstState}, which isn't an Indian state code.`);
  }
  if (gstinCheckDigit(value.slice(0, 14)) !== value[14]) {
    errors.push("The GSTIN's last character doesn't match. Please check it for typos.");
  }
  if (!PAN_HOLDER[pan[3]]) {
    errors.push("The PAN inside this GSTIN isn't valid.");
  }
  if (stateCode && details.stateName && gstState !== stateCode) {
    errors.push(
      `This GSTIN is registered in ${details.stateName}, but you selected ${stateName(stateCode) || "another state"}.`
    );
  }

  return { ok: errors.length === 0, value, errors, details };
}

function checkUdyam(input, stateCode) {
  const value = clean(input);
  const match = value.match(UDYAM_PATTERN);

  if (!match) {
    return {
      ok: false,
      value,
      errors: ["The Udyam number should look like UDYAM-TN-02-0012345."],
      details: {},
    };
  }

  const letters = match[1];
  const state = STATES.find((s) => s.letters.includes(letters));
  const errors = [];
  const details = {
    stateLetters: letters,
    stateCode: state?.code || null,
    stateName: state?.name || null,
    district: match[2],
  };

  if (!state) {
    errors.push(`"${letters}" in the Udyam number isn't an Indian state code.`);
  } else if (stateCode && state.code !== stateCode) {
    errors.push(
      `This Udyam number is from ${state.name}, but you selected ${stateName(stateCode) || "another state"}.`
    );
  }

  return { ok: errors.length === 0, value, errors, details };
}

module.exports = {
  STATES,
  stateName,
  gstinCheckDigit,
  checkGstin,
  checkUdyam,
};
