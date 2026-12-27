import Hero from "../home/Hero";
import LoadingScreen from "../home/LoadingScreen";
import Navbar from "../home/Navbar";
import Features from "../home/Features";
import Workflow from "../home/Workflow";
import AboutUs from "../home/AboutUs";
import Pricing from "../home/Pricing";
import FinalCta from "../home/FinalCta";
import Footer from "../home/Footer";
import HomeHelp from "../home/HomeHelp";
function Home() {
  return (
    <>
      <LoadingScreen />
      <Navbar />
      <Hero />
      <Features />
      <Workflow />
      <AboutUs />
      <Pricing />
      <FinalCta />
      <Footer />
      <HomeHelp />
    </>
  );
}

export default Home;
