import { useNavigate } from "react-router-dom";
import ventrixlogomark from "../../assets/ventrix-logo-mark.png";
function LoginNavbar() {
  const navigate = useNavigate();
  return (
    <header className="login_header">
      <div className="login_container login_header-inner">
          <div className="login_brand-mark">
            <img
              src={ventrixlogomark}
              alt="VentrixCarros Logo"
              className="brand-logo"
            />
          </div>
        <nav className="login_nav">
          <a onClick={() => navigate("/")}>Home</a>
          <a onClick={() => navigate("/signup")}>Sign up</a>
          <p
            className="login_btn login_btn-outline"
            onClick={() => navigate("/")}
          >
            Back to site
          </p>
        </nav>
      </div>
    </header>
  );
}

export default LoginNavbar;
