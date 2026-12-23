import ForgotPasswordForm from "../components/Login/ForgotPasswordForm";
import LoginNavbar from "../components/Login/LoginNavbar";
import Footer from "../home/Footer";
import "../components/Login/login.css";

function ForgotPassword() {
  return (
    <div className="login-page">
      <LoginNavbar />
      <ForgotPasswordForm />
      <Footer />
    </div>
  );
}

export default ForgotPassword;
