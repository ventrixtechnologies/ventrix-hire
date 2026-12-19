import LoginForm from "../components/Login/LoginForm";
import LoginNavbar from "../components/Login/LoginNavbar";
import Footer from "../home/Footer";
import "../components/Login/login.css"
function Login() {
  return (
    <div className="login-page">
      <LoginNavbar />
      <LoginForm />
      <Footer />
    </div>
  );
}

export default Login;
