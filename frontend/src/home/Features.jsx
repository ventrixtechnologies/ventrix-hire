import { motion } from "framer-motion";
import ai from "../assets/f/ai.mp4";
import smart from "../assets/f/smart.mp4";
import video4 from "../assets/f/video4.mp4";
import hiring from "../assets/f/hiring.mp4";
import video2 from "../assets/f/video2.mp4";
const features = [
  {
    id: 1,
    title: "Smart job management",
    description:
      "Create job openings, enter requirements, generate AI descriptions, preview listings, and publish roles in minutes.",
    video: smart,
    wide: true,
  },
  {
    id: 2,
    title: "AI recruitment",
    description:
      "Generate professional job descriptions and intelligent candidate match scores.",
    video: ai,
  },
  {
    id: 3,
    title: "Candidate profiles",
    description:
      "Review resumes, skills, experience, education, and AI analysis.",
    video: video4,
  },
  {
    id: 4,
    title: "Interview workflow",
    description:
      "Schedule interviews, send notifications, and collect recruiter feedback.",
    video: video2,
  },
  {
    id: 5,
    title: "Hiring analytics",
    description:
      "Monitor applications, shortlists, interviews, selections, and hiring results.",
    video: hiring,
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};
// Heading animation
const headingVariants = {
  hidden: {
    opacity: 0,
    y: -60,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut",
    },
  },
};

// Paragraph animation
const textVariants = {
  hidden: {
    opacity: 0,
    y: 30,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
    },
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
            Everything your HR team needs
          </motion.h2>
          <motion.p variants={textVariants}>
            Post roles, screen candidates automatically, schedule interviews,
            and track hiring performance in one place.
          </motion.p>
        </motion.div>

        {/* Cards */}
        <motion.div
          className="feature-grid"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {features.map((feature) => (
            <motion.article
              key={feature.id}
              variants={cardVariants}
              className={`feature-card ${feature.wide ? "wide" : ""}`}
            >
              <video
                src={feature.video}
                autoPlay
                muted
                loop
                playsInline
                className="feature-video"
              />

              <div className="feature-body">
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export default Features;
