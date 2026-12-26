import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FALLBACK_PLAN,
  offerEndLabel,
  planCurrentPrice,
  planHasLaunchOffer,
  planHasOffer,
} from "../utils/launchOffer";

const rupees = (value) => `₹ ${Number(value || 0).toLocaleString("en-IN")}`;

// Fetch the live plan configured by the admin.
function useHomePlan() {
  const [plan, setPlan] = useState(FALLBACK_PLAN);

  useEffect(() => {
    const base = (
      import.meta.env.VITE_API_BASE_URL ||
      window.APP_CONFIG?.API_BASE_URL ||
      ""
    ).replace(/\/+$/, "");

    if (!base) return undefined;

    let cancelled = false;

    fetch(`${base}/plans`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const first = data?.plans?.[0];

        if (!cancelled && first) {
          setPlan(first);
        }
      })
      .catch((error) => {
        console.error("Failed to load pricing plan:", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return plan;
}

const planFeatures = [
  "Full company dashboard access",
  "Unlimited job postings",
  "AI job description generator",
  "AI candidate screening",
  "Interview management",
  "Analytics dashboard",
];

const headingVariants = {
  hidden: { opacity: 0, y: -60 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: "easeOut" },
  },
};

const textVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7 },
  },
};

const priceCardVariants = {
  hidden: {
    opacity: 0,
    scale: 0.8,
    y: 80,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut",
      when: "beforeChildren",
      staggerChildren: 0.12,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};

function Pricing() {
  const plan = useHomePlan();

  const offer = planHasOffer(plan);
  const free = planHasLaunchOffer(plan);

  const period = plan.billing_cycle === "yearly" ? "year" : "month";

  const currentPrice = planCurrentPrice(plan);
  const originalPrice = Number(plan.price || 0);

  return (
    <section id="pricing" className="pricing">
      <div className="container">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="price-head"
        >
          <motion.h2 variants={headingVariants}>
            Simple monthly pricing
          </motion.h2>

          <motion.p variants={textVariants}>
            Activate full dashboard access with one affordable subscription.
          </motion.p>
        </motion.div>

        <motion.div
          className="price-card"
          variants={priceCardVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          whileHover={{
            y: -10,
            boxShadow: "0px 20px 45px rgba(0, 0, 0, 0.15)",
            transition: { duration: 0.3 },
          }}
        >
          <motion.span variants={itemVariants} className="price-badge">
            {offer ? "Special launch offer" : "Company Plan"}
          </motion.span>

          <motion.div variants={itemVariants} className="price-amount">
            {offer && <s className="price-old">{rupees(originalPrice)}</s>}

            <span className="price">{rupees(currentPrice)}</span>
          </motion.div>

          {offer && (
            <motion.div variants={itemVariants} className="price-offer-note">
              Offer ends {offerEndLabel(plan)}
            </motion.div>
          )}

          <motion.div variants={itemVariants} className="price-period">
            per {period}
          </motion.div>

          <motion.div variants={itemVariants} className="price-divider" />

          <motion.ul className="price-list">
            {planFeatures.map((item) => (
              <motion.li key={item} variants={itemVariants}>
                {item}
              </motion.li>
            ))}
          </motion.ul>

          <motion.a
            variants={itemVariants}
            href="/signup"
            className="btn btn-light"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {free
              ? "Start free"
              : `Choose ${rupees(currentPrice)} / ${
                  period === "year" ? "Year" : "Month"
                }`}

            <span className="btn-arrow">→</span>
          </motion.a>

          <motion.p variants={itemVariants} className="price-note">
            {offer
              ? `${
                  free
                    ? `First ${period} free`
                    : `Offer price for your first ${period}`
                } · ${rupees(originalPrice)} / ${period} after that`
              : "No setup fees · Cancel anytime"}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}

export default Pricing;
