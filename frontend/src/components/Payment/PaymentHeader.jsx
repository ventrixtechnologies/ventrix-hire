import ventrixLogo from "../../assets/ventrix-logo-mark.png";
import { useNavigate } from "react-router-dom";
function PaymentHeader() {
  const navigate = useNavigate();
  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
         
            <img
              src={ventrixLogo}
              alt="VentrixCarros logo"
              className="brandlogo_payment"/>
            
          

          <div className="nav-actions">
            <p onClick={() => navigate("/signup")} className="btn btn-outline">
              ← Sign in
            </p>

            <p onClick={() => navigate()} className="btn btn-outline">
              Need help?
            </p>
          </div>
        </div>
      </header>
    </>
  );
}

export default PaymentHeader;
