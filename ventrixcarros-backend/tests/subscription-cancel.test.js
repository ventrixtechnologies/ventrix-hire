const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../src/models/User");
const Subscription = require("../src/models/Subscription");
const subscriptionService = require("../src/services/subscriptionService");

test("cancel ends the active subscription straight away", async (t) => {
  let saved = null;
  t.mock.method(User, "findByPk", async () => ({ id: 1, company_id: 7 }));
  t.mock.method(Subscription, "findOne", async () => ({
    id: 5,
    status: "active",
    async update(values) { saved = values; Object.assign(this, values); return this; },
  }));

  const before = Date.now();
  const result = await subscriptionService.cancelCurrentSubscription(1);

  assert.equal(result.status, "cancelled");
  assert.equal(saved.status, "cancelled");
  assert.ok(saved.ends_at.getTime() >= before);
});

test("cancel returns 404 when there is no active subscription", async (t) => {
  t.mock.method(User, "findByPk", async () => ({ id: 1, company_id: 7 }));
  t.mock.method(Subscription, "findOne", async () => null);

  await assert.rejects(
    subscriptionService.cancelCurrentSubscription(1),
    (error) => error.status === 404,
  );
});
