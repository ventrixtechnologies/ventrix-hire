import SignupFooter from "../components/Signup/SignupFooter";
import SignupForm from "../components/Signup/SignupForm";
import SignupNavbar from "../components/Signup/SignupNavbar";
import "../components/Signup/signup.css";
function Signup() {
  return (
    <>
      <SignupNavbar />
      <SignupForm />
      <SignupFooter />
    </>
  );
}

export default Signup;
