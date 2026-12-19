const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const User = require("../src/models/User");
const Payment = require("../src/models/Payment");
const paymentService = require("../src/services/paymentService");
const paymentController = require("../src/controllers/paymentController");

function fakeRes() {
  const result = { status: 200 };
  return {
    result,
    status(code) { result.status = code; return this; },
    json(body) { result.body = body; return this; },
  };
}

function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const restore = () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  let result;
  try {
    result = fn();
  } catch (error) {
    restore();
    throw error;
  }
  if (result && typeof result.then === "function") return result.finally(restore);
  restore();
  return result;
}

test("payment config picks Razorpay when its keys are set and never exposes the secret", () => {
  withEnv(
    { PAYMENT_PROVIDER: undefined, RAZORPAY_KEY_ID: "rzp_test_id", RAZORPAY_KEY_SECRET: "shh" },
    () => {
      const res = fakeRes();
      paymentController.getConfig({}, res);
      assert.equal(res.result.body.provider, "razorpay");
      assert.equal(res.result.body.razorpayKeyId, "rzp_test_id");
      assert.equal(JSON.stringify(res.result.body).includes("shh"), false);
    },
  );
});

test("payment config falls back to PayU, and PAYMENT_PROVIDER wins", () => {
  withEnv({ PAYMENT_PROVIDER: undefined, RAZORPAY_KEY_ID: undefined, RAZORPAY_KEY_SECRET: undefined }, () => {
    assert.equal(paymentController.getActiveProvider(), "payu");
  });
  withEnv({ PAYMENT_PROVIDER: "payu", RAZORPAY_KEY_ID: "id", RAZORPAY_KEY_SECRET: "secret" }, () => {
    assert.equal(paymentController.getActiveProvider(), "payu");
  });
});

test("create-order rejects a missing plan with 400", async () => {
  const res = fakeRes();
  await paymentController.createRazorpayOrder({ user: { id: 1 }, body: {} }, res);
  assert.equal(res.result.status, 400);
});

test("verify rejects missing fields with 400", async () => {
  const res = fakeRes();
  await paymentController.verifyRazorpayPayment(
    { user: { id: 1 }, body: { razorpay_order_id: "order_1" } },
    res,
  );
  assert.equal(res.result.status, 400);
  assert.deepEqual(res.result.body.missing, ["razorpay_payment_id", "razorpay_signature"]);
});

test("verify rejects a wrong signature with 400 and does not mark anything paid", async (t) => {
  t.mock.method(User, "findByPk", async () => ({ id: 1, company_id: 7 }));
  t.mock.method(Payment, "findOne", async () => ({
    provider_order_id: "order_ABC",
    subscription_id: 3,
    update: () => { throw new Error("must not update"); },
  }));

  await withEnv({ RAZORPAY_KEY_SECRET: "test_secret" }, async () => {
    const wrong = crypto.createHmac("sha256", "other_secret").update("order_ABC|pay_1").digest("hex");
    const res = fakeRes();
    await paymentController.verifyRazorpayPayment(
      {
        user: { id: 1 },
        body: { razorpay_order_id: "order_ABC", razorpay_payment_id: "pay_1", razorpay_signature: wrong },
      },
      res,
    );
    assert.equal(res.result.status, 400);
    assert.equal(res.result.body.success, false);
    assert.match(res.result.body.message, /signature/i);
  });
});

test("verify accepts the correct HMAC-SHA256 signature and moves on to confirm with Razorpay", async (t) => {
  t.mock.method(User, "findByPk", async () => ({ id: 1, company_id: 7 }));
  t.mock.method(Payment, "findOne", async () => ({ provider_order_id: "order_ABC", subscription_id: 3 }));

  await withEnv({ RAZORPAY_KEY_SECRET: "test_secret" }, async () => {
    const good = crypto.createHmac("sha256", "test_secret").update("order_ABC|pay_1").digest("hex");
    // With no Razorpay client configured the service stops after the signature check
    await assert.rejects(
      paymentService.verifySubscriptionPayment(1, {
        razorpay_order_id: "order_ABC",
        razorpay_payment_id: "pay_1",
        razorpay_signature: good,
      }),
      (error) => error.status === 503,
    );
  });
});
