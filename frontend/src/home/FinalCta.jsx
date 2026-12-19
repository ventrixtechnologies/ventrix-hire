import { useNavigate } from "react-router-dom";
function FinalCta() {
  const navigate = useNavigate();
  return (
    <section className="final-cta">
      <div className="container">
        <h2>Start hiring smarter today</h2>
        <p>
          Create your company account, activate your subscription, and manage
          your complete hiring workflow with AI.
        </p>
        <button
          type="button"
          onClick={() => navigate("/signup")}
          className="get-started-btn"
        >
          Get started now
        </button>
      </div>
    </section>
  );
}

export default FinalCta;
