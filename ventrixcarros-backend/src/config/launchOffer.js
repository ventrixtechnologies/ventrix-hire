// Special launch offer: every plan costs Rs 0 until the offer ends.
// LAUNCH_OFFER_ENDS_AT overrides the end time; LAUNCH_OFFER_ENABLED=false turns it off.
const DEFAULT_ENDS_AT = "2027-01-01T00:00:00+05:30";

function getLaunchOffer(now = new Date()) {
  const endsAt = new Date(process.env.LAUNCH_OFFER_ENDS_AT || DEFAULT_ENDS_AT);
  const enabled = String(process.env.LAUNCH_OFFER_ENABLED || "true").toLowerCase() !== "false";
  const active = enabled && !Number.isNaN(endsAt.getTime()) && now < endsAt;
  return {
    active,
    price: 0,
    endsAt: Number.isNaN(endsAt.getTime()) ? null : endsAt.toISOString(),
  };
}

module.exports = { getLaunchOffer };
