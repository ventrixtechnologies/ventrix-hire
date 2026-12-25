import { motion } from "framer-motion";
import { isLaunchOfferActive, LAUNCH_OFFER_END_LABEL } from "../utils/launchOffer";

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

// Pricing card animation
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

// Individual pricing content animation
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
  const offer = isLaunchOfferActive();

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

        {/* Animated Pricing Card */}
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
            {offer && <s className="price-old">₹ 499</s>}
            <span className="price">{offer ? "₹ 0" : "₹ 499"}</span>
          </motion.div>

          {offer && (
            <motion.div variants={itemVariants} className="price-offer-note">
              Offer ends {LAUNCH_OFFER_END_LABEL}
            </motion.div>
          )}

          <motion.div variants={itemVariants} className="price-period">
            per month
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
            {offer ? "Start free" : "Choose ₹499 / Month"}
            <span className="btn-arrow">→</span>
          </motion.a>

          <motion.p variants={itemVariants} className="price-note">
            {offer
              ? "First month free · ₹499 / month after that"
              : "No setup fees · Cancel anytime"}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}

export default Pricing;
