import React, { useEffect, useRef, useState } from "react";

const loadingSteps = [
  "Preparing your workspace...",
  "Loading career opportunities...",
  "Getting AI tools ready...",
  "Almost ready to get started...",
];

export default function LoadingScreen({ onFinish }) {
  const [progress, setProgress] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((current) => {
        if (current >= 100) {
          clearInterval(interval);
          return 100;
        }

        return Math.min(current + Math.floor(Math.random() * 4) + 1, 100);
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress < 100 || finished.current) return;

    finished.current = true;

    const timeout = setTimeout(() => {
      setIsClosing(true);

      setTimeout(() => {
        onFinish?.();
      }, 450);
    }, 500);

    return () => clearTimeout(timeout);
  }, [progress, onFinish]);

  const currentStep = Math.min(
    Math.floor(progress / 26),
    loadingSteps.length - 1,
  );

  const handleSkip = () => {
    if (finished.current) return;

    finished.current = true;
    setIsClosing(true);

    setTimeout(() => {
      onFinish?.();
    }, 450);
  };

  return (
    <div className={`vx-loader ${isClosing ? "vx-loader-hide" : ""}`}>
      <header className="vx-loader-header">
        <div className="vx-loader-brand">
          <div className="vx-loader-logo">V</div>
          <span>
            Ventrix<span>Hire</span>
          </span>
        </div>

        <button className="vx-loader-skip" onClick={handleSkip}>
          Skip <span>→</span>
        </button>
      </header>

      <main className="vx-loader-main">
        <div className="vx-loader-label">
          <span className="vx-loader-live-dot"></span>
          YOUR NEXT CHAPTER STARTS HERE
        </div>

        <h1>
          Build your future.
          <br />
          <span>Find your opportunity.</span>
        </h1>

        <p className="vx-loader-description">
          Welcome to VentrixHire — your smarter career companion. Discover
          opportunities, connect with companies, and take the next step in your
          professional journey.
        </p>

        <div className="vx-loader-features">
          <div>
            <span className="vx-feature-icon">✦</span>
            AI-powered job matching
          </div>
          <div>
            <span className="vx-feature-icon">✓</span>
            Smarter career opportunities
          </div>
          <div>
            <span className="vx-feature-icon">↗</span>
            Your career, moving forward
          </div>
        </div>

        <section className="vx-loader-progress">
          <div className="vx-loader-progress-top">
            <span>{loadingSteps[currentStep]}</span>
            <strong>{progress}%</strong>
          </div>

          <div
            className="vx-loader-progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="vx-loader-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="vx-loader-progress-bottom">
            <span>Getting everything ready for you</span>
            <span>Please wait...</span>
          </div>
        </section>
      </main>

      <footer className="vx-loader-footer">
        <span>VENTRIXHIRE</span>
        <span>Smarter hiring. Better careers.</span>
      </footer>
    </div>
  );
}
