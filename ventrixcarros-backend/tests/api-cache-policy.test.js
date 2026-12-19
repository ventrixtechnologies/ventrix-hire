const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("API responses are not cached or returned as conditional 304s", async () => {
  const url = `${baseUrl}/api/health`;
  const response = await fetch(url);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("etag"), null);

  const conditionalResponse = await fetch(url, {
    headers: { "If-None-Match": '"stale-api-etag"' },
  });

  assert.equal(conditionalResponse.status, 200);
  assert.equal(conditionalResponse.headers.get("etag"), null);
});
