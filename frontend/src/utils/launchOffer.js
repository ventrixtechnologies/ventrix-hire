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

// How long the offer has left, in words: "Last day", "Only 2 days left".
// Counted in India calendar days, and only shown in the final two weeks.
export function offerTimeLeft(plan, now = Date.now()) {
  if (!plan?.offer_ends_at) return "";
  const end = new Date(plan.offer_ends_at).getTime();
  if (Number.isNaN(end) || end <= now) return "";
  const days = Math.ceil((end - now) / 86400000);
  if (days <= 1) return "Last day";
  if (days <= 14) return `Only ${days} days left`;
  return "";
}

// "Only 5 days left · ends 1 Jan 2027", or just "Ends 1 Jan 2027" when the end is far off.
export function offerDeadline(plan) {
  const left = offerTimeLeft(plan);
  const date = offerEndLabel(plan);
  if (!date) return left;
  return left ? `${left} · ends ${date}` : `Ends ${date}`;
}
