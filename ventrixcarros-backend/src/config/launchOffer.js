// Plan offers: a plan can have an offer price that applies until its offer end date.
// After that date companies pay the plan's normal price.
// LAUNCH_OFFER_ENABLED=false switches every offer off.
// LAUNCH_OFFER_ENDS_AT is only used once, to fill in plans that existed before offers were stored on plans.
const DEFAULT_ENDS_AT = "2027-01-01T00:00:00+05:30";

function offersEnabled() {
  return String(process.env.LAUNCH_OFFER_ENABLED || "true").toLowerCase() !== "false";
}

function defaultOfferEndsAt() {
  const endsAt = new Date(process.env.LAUNCH_OFFER_ENDS_AT || DEFAULT_ENDS_AT);
  return Number.isNaN(endsAt.getTime()) ? null : endsAt;
}

// The offer on one plan right now: { active, price, endsAt }.
function getPlanOffer(plan, now = new Date()) {
  const raw = plan?.offer_price;
  const price = raw === null || raw === undefined || raw === "" ? null : Number(raw);
  const endsAt = plan?.offer_ends_at ? new Date(plan.offer_ends_at) : null;
  const active =
    offersEnabled() &&
    price !== null &&
    Number.isFinite(price) &&
    price < Number(plan.price) &&
    endsAt !== null &&
    !Number.isNaN(endsAt.getTime()) &&
    now < endsAt;
  return {
    active,
    price: active ? price : null,
    endsAt: active ? endsAt.toISOString() : null,
  };
}

// What a company pays for a plan today.
function effectivePlanPrice(plan, now = new Date()) {
  const offer = getPlanOffer(plan, now);
  return offer.active ? offer.price : Number(plan.price);
}

module.exports = { getPlanOffer, effectivePlanPrice, defaultOfferEndsAt, offersEnabled };
