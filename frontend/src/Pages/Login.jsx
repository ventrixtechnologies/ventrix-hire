import LoginForm from "../components/Login/LoginForm";
import LoginNavbar from "../components/Login/LoginNavbar";
import Footer from "../home/Footer";
import "../components/Login/login.css"
function Login() {
  return (
    <>
      <LoginNavbar />
      <LoginForm />
      <Footer />
    </>
  );
}

export default Login;
