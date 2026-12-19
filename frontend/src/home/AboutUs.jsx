import about1 from "../assets/about1.jpeg";
import about2 from "../assets/about2.jpeg";
import about3 from "../assets/about3.jpeg";
import about4 from "../assets/about4.jpeg";
import { motion, MotionConfig } from "framer-motion";

const values = [
  {
    title: "Our Purpose",
    text: "We aim to reduce the complexity of recruitment and help organizations build strong teams by making talent acquisition easier and more efficient.",
  },
  {
    title: "Our Approach",
    text: "We combine technology, simplicity, and a people-first approach to improve the way organizations discover, evaluate, and hire talent.",
  },
  {
    title: "Our Commitment",
    text: "At VentrixHire, we believe every successful business starts with the right people. We are committed to supporting HR teams and recruiters with better hiring experiences and smarter recruitment management.",
  },
];

function AboutUs() {
  const image = [about1, about2, about3, about4];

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
    visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
  };

  const containerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.2 } },
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.7, y: 60, rotate: -5 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      rotate: 0,
      transition: { duration: 0.7, ease: "easeOut" },
    },
  };

  const valueVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="about" className="about-us">
        <div className="container">
          {/* Intro */}
          <motion.div
            className="about-head"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.h2 variants={headingVariants}>About VentrixHire</motion.h2>

            <motion.p className="about-tagline" variants={textVariants}>
              Transforming the Way Businesses Hire Talent
            </motion.p>

            <motion.p className="about-lead" variants={textVariants}>
              VentrixHire is a modern HR and recruitment platform focused on
              simplifying the hiring process for businesses, HR professionals,
              and recruitment teams.
            </motion.p>

            <motion.p variants={textVariants}>
              We understand that finding the right talent is one of the most
              important parts of building a successful organization. That's why
              VentrixHire aims to make recruitment more organized, efficient,
              and accessible through technology-driven solutions.
            </motion.p>

            <motion.p variants={textVariants}>
              Our platform focuses on helping companies manage job openings,
              candidate applications, recruitment activities, and hiring
              processes from one place.
            </motion.p>
          </motion.div>

          {/* Images */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="about_section"
          >
            {image.map((item, index) => (
              <motion.div
                key={index}
                variants={cardVariants}
                whileHover={{
                  y: -12,
                  scale: 1.04,
                  transition: { duration: 0.3 },
                }}
                className="about_section-box"
              >
                <img
                  src={item}
                  alt={`About VentrixHire ${index + 1}`}
                  className="about_section-img"
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Purpose / Approach / Commitment */}
          <motion.div
            className="about-values"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            {values.map((item) => (
              <motion.article
                key={item.title}
                className="about-value"
                variants={valueVariants}
              >
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </motion.article>
            ))}
          </motion.div>

          {/* Closing line */}
          <motion.div
            className="about-closing"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <p>
              <span>VentrixHire</span> Making Hiring Smarter, Simpler, and
              Better.
            </p>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}

export default AboutUs;
