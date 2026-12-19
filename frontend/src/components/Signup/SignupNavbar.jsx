
import { useNavigate } from "react-router-dom";
import ventrixlogomark from "../../assets/ventrix-logo-mark.png";
function SignupNavbar() {
  const navigate = useNavigate();
  return (
    <>
      <header className="signup_header">
        <div className="signup_container signup_header-inner">
          <div className="brand">
            <img
              src={ventrixlogomark}
              alt="VentrixCarros Logo"
              className="signup_brand-logo"
            />
          </div>

          <nav className="signup_nav">
            <a onClick={() => navigate("/")}>Home</a>
            <p
              onClick={() => navigate("/")}
              className="signup_btn signup_btn-outline"
            >
              Back to site
            </p>
          </nav>
        </div>
      </header>
    </>
  );
}

export default SignupNavbar;
