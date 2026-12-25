// Plan offers come from the backend: each plan can have offer_price and offer_ends_at.
// The backend only sends them while the offer is running and decides who gets it.

// The fallback used before the plans have loaded.
const FALLBACK_OFFER_ENDS_AT = new Date("2027-01-01T00:00:00+05:30");
export const FALLBACK_PLAN = {
  price: 499,
  currency: "INR",
  billing_cycle: "monthly",
  offer_price: Date.now() < FALLBACK_OFFER_ENDS_AT.getTime() ? 0 : null,
  offer_ends_at: Date.now() < FALLBACK_OFFER_ENDS_AT.getTime() ? FALLBACK_OFFER_ENDS_AT.toISOString() : null,
};

// True while the plan has any offer price.
export function planHasOffer(plan) {
  return Boolean(plan) && plan.offer_price !== null && plan.offer_price !== undefined && plan.offer_price !== "";
}

// True when the plan is free right now.
export function planHasLaunchOffer(plan) {
  return planHasOffer(plan) && Number(plan.offer_price) === 0;
}

// What the company pays today.
export function planCurrentPrice(plan) {
  if (!plan) return 0;
  return planHasOffer(plan) ? Number(plan.offer_price) : Number(plan.price);
}

// "1 Jan 2027", in India time.
export function offerEndLabel(plan) {
  if (!plan?.offer_ends_at) return "";
  const date = new Date(plan.offer_ends_at);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
