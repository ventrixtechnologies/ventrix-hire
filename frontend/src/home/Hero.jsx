import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import heroVideo from "../assets/home-hero.mp4";
import mobileVideo from "../assets/mobile-view-video.mp4";

// Matches the 767px breakpoint used in your CSS
const MOBILE_QUERY = "(max-width: 767px)";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(MOBILE_QUERY).matches,
  );

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

function Hero() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const videoSrc = isMobile ? mobileVideo : heroVideo;

  return (
    <section id="home" className="hero">
      {/* key forces the video to reload when the source changes */}
      <video
        key={videoSrc}
        className="hero-video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      >
        <source src={videoSrc} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div className="container hero-grid">
        <div className="hero-actions">
          <p onClick={() => navigate("/signup")} className="hero-btn">
            Create company account ➜
          </p>
        </div>
      </div>
    </section>
  );
}

export default Hero;
