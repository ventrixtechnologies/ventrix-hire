import { motion } from "framer-motion";
const workflowSteps = [
  {
    id: 1,
    title: "Apply",
    description: "Candidates submit their profile and resume.",
  },
  {
    id: 2,
    title: "AI screening",
    description: "The platform evaluates skills, experience, and fit.",
  },
  {
    id: 3,
    title: "Interview",
    description: "Recruiters schedule interviews and collect feedback.",
  },
  {
    id: 4,
    title: "Hire",
    description: "Select the right candidate and complete the process.",
  },
];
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

function Workflow() {
  return (
    <section id="workflow" className="workflow">
      <div className="container">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="workflow-head"
        >
          <motion.h2 variants={headingVariants}>
            From application to hire
          </motion.h2>

          <motion.p variants={textVariants}>
            A clear workflow that reduces manual screening and helps recruiters
            focus on the right people.
          </motion.p>
        </motion.div>

        <div className="workflow-grid">
          {workflowSteps.map((step) => (
            <article className="step" key={step.id}>
              <div className="step-number">{step.id}</div>

              <h3>{step.title}</h3>

              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Workflow;
