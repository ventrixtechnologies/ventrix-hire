import HomeHelp from "../home/HomeHelp";
import SignupFooter from "../components/Signup/SignupFooter";
import SignupForm from "../components/Signup/SignupForm";
import SignupNavbar from "../components/Signup/SignupNavbar";
import "../components/Signup/signup.css";
function Signup() {
  return (
    <>
    <div className="signup-page">
      <SignupNavbar />
      <SignupForm />
      <SignupFooter />
    </div>
    {/* Kept outside the page so its reset styles don't strip the dialog. */}
    <HomeHelp showAssistant={false} showSupport />
    </>
  );
}

export default Signup;
