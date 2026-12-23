const test = require("node:test");
const assert = require("node:assert/strict");
const { checkGstin, checkUdyam } = require("../src/utils/companyIdentifiers");

test("valid GSTINs pass and give the state and PAN", () => {
  const result = checkGstin("27aapfu0939f1zv", "27");
  assert.equal(result.ok, true);
  assert.equal(result.value, "27AAPFU0939F1ZV");
  assert.equal(result.details.stateName, "Maharashtra");
  assert.equal(result.details.pan, "AAPFU0939F");
  assert.equal(checkGstin("29AAGCB7383J1Z4", "29").ok, true);
});

test("GSTINs with a wrong check digit, bad format or other state fail", () => {
  assert.match(checkGstin("27AAPFU0939F1ZX").errors.join(" "), /last character/);
  assert.match(checkGstin("27AAPFU0939").errors.join(" "), /15 characters/);
  assert.match(checkGstin("27AAPFU0939F1ZV", "33").errors.join(" "), /Maharashtra.*Tamil Nadu/);
  assert.match(checkGstin("99AAPFU0939F1ZV").errors.join(" "), /isn't an Indian state code/);
});

test("Udyam numbers are checked for format and state", () => {
  assert.equal(checkUdyam("udyam-tn-02-0012345", "33").ok, true);
  assert.equal(checkUdyam("UDYAM-TS-01-0000001", "36").ok, true);
  assert.match(checkUdyam("UDYAM-MH-26-0001234", "33").errors.join(" "), /Maharashtra/);
  assert.match(checkUdyam("UDYAM-TN-2-12345").errors.join(" "), /should look like/);
  assert.match(checkUdyam("UDYAM-ZZ-02-0012345").errors.join(" "), /isn't an Indian state code/);
});
