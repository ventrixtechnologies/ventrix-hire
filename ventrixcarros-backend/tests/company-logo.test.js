const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanLogo } = require("../src/services/companyVerificationService");

// Smallest real PNG header (8-byte signature + IHDR start).
const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").toString("base64");

test("accepts a real PNG data URL and treats empty as no logo", () => {
  assert.equal(cleanLogo(`data:image/png;base64,${png}`), `data:image/png;base64,${png}`);
  assert.equal(cleanLogo(""), null);
  assert.equal(cleanLogo(undefined), null);
});

test("rejects files that are not the image type they claim", () => {
  const fake = Buffer.from("this is not an image").toString("base64");
  assert.throws(() => cleanLogo(`data:image/png;base64,${fake}`), /PNG, JPG or WebP/);
  assert.throws(() => cleanLogo(`data:image/svg+xml;base64,${png}`), /PNG, JPG or WebP/);
  assert.throws(() => cleanLogo("https://example.com/logo.png"), /PNG, JPG or WebP/);
});

test("rejects logos over 250 KB", () => {
  assert.throws(() => cleanLogo(`data:image/png;base64,${"A".repeat(360000)}`), /250 KB/);
});
