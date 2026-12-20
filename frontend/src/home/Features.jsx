import { motion } from "framer-motion";

import f1 from "../assets/f1.jpeg";
import f2 from "../assets/f2.jpeg";
import f3 from "../assets/f3.jpeg";
import f4 from "../assets/f4.jpeg";
import f5 from "../assets/f5.jpeg";

const features = [
  { id: 1, image: f1 },
  { id: 2, image: f2 },
  { id: 3, image: f3 },
  { id: 4, image: f4 },
  { id: 5, image: f5 },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15 } },
};

const imageVariants = {
  hidden: { opacity: 0, y: 45, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

const headingVariants = {
  hidden: { opacity: 0, y: -35 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: "easeOut" },
  },
};

const textVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: 0.15, ease: "easeOut" },
  },
};

function Features() {
  return (
    <section id="features" className="features">
      <div className="container">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="features-head"
        >
          <motion.h2 variants={headingVariants}>
            Everything Your HR Team Needs
          </motion.h2>

          <motion.p variants={textVariants}>
            Post roles, screen candidates automatically, schedule interviews,
            and track hiring performance in one place.
          </motion.p>
        </motion.div>

        <motion.div
          className="feature-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {features.map((feature) => (
            <motion.img
              key={feature.id}
              variants={imageVariants}
              src={feature.image}
              alt={`VentrixHire feature ${feature.id}`}
              className="feature-image"
              loading="lazy"
              whileHover={{
                y: -10,
                scale: 1.025,
                transition: { duration: 0.25, ease: "easeOut" },
              }}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export default Features;
