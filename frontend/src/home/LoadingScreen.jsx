import { useEffect, useState } from "react";
import ventrixLogo from "../assets/ventrix-logo-mark.png";

function LoadingScreen() {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Initialising platform");
  const [isComplete, setIsComplete] = useState(false);

  const messages = [
    "Initialising platform",
    "Loading recruitment modules",
    "Preparing AI screening",
    "Connecting dashboard",
    "Almost ready",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        const nextProgress = Math.min(prev + Math.random() * 12 + 6, 100);

        const messageIndex = Math.min(
          Math.floor(nextProgress / 20),
          messages.length - 1,
        );

        if (nextProgress >= 100) {
          clearInterval(interval);
          setIsComplete(true);
          setStatus("Welcome to VentrixCarros");
        } else {
          setStatus(messages[messageIndex]);
        }

        return nextProgress;
      });
    }, 260);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isComplete) return;

    const timeout = setTimeout(() => {
      // Hide loading screen after completion
      setIsComplete("hidden");
    }, 700);

    return () => clearTimeout(timeout);
  }, [isComplete]);

  return (
    <section
      id="loadingScreen"
      className={isComplete === "hidden" ? "hidden" : ""}
    >
      <div className="loader-box">
        <div className="loader-logo">
          <img src={ventrixLogo} alt="VentrixCarros Logo" />
        </div>
        <div className="loader-brand">VENTRIXCARROS</div>
        <div className="loader-subtext">Preparing your AI hiring workspace</div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-meta">
          <span>{status}</span>
          <span>{Math.floor(progress)}%</span>
        </div>
      </div>
    </section>
  );
}

export default LoadingScreen;
