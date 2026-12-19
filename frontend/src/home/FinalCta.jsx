import { useNavigate } from "react-router-dom";
function FinalCta() {
  const navigate = useNavigate();
  return (
    <section class="final-cta">
      <div class="container">
        <h2>Start hiring smarter today</h2>
        <p>
          Create your company account, activate your subscription, and manage
          your complete hiring workflow with AI.
        </p>
        <p onClick={() => navigate("/signup")} class="btn btn-primary">
          Get started now
        </p>
      </div>
    </section>
  );
}

export default FinalCta;
