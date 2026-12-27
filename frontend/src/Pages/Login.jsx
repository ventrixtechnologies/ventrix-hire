import HomeHelp from "../home/HomeHelp";
import LoginForm from "../components/Login/LoginForm";
import LoginNavbar from "../components/Login/LoginNavbar";
import Footer from "../home/Footer";
import "../components/Login/login.css"
function Login() {
  return (
    <>
    <div className="login-page">
      <LoginNavbar />
      <LoginForm />
      <Footer />
    </div>
    {/* Kept outside the page so its reset styles don't strip the dialog. */}
    <HomeHelp showAssistant={false} showSupport />
    </>
  );
}

export default Login;
