import React, { useEffect, useRef, useState } from "react";
import ventrixLogo from "../assets/ventrix-logo-mark.png";

export default function LoadingScreen({ onFinish }) {
  const [progress, setProgress] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    const duration = 1200; // Total loading duration: 1.2 seconds
    const intervalTime = 20;
    const steps = duration / intervalTime;
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;

      const nextProgress = Math.min(
        Math.round((currentStep / steps) * 100),
        100,
      );

      setProgress(nextProgress);

      if (nextProgress >= 100) {
        clearInterval(interval);
      }
    }, intervalTime);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress < 100 || finished.current) return;

    finished.current = true;

    const timeout = setTimeout(() => {
      setIsClosing(true);

      const closeTimeout = setTimeout(() => {
        onFinish?.();
      }, 250);

      return () => clearTimeout(closeTimeout);
    }, 200);

    return () => clearTimeout(timeout);
  }, [progress, onFinish]);

  return (
    <div className={`vx-loader ${isClosing ? "vx-loader-hide" : ""}`}>
      <main className="vx-loader-content">
        <div className="vx-loader-logo-wrap">
          <div className="vx-loader-logo-glow" />

          <div className="vx-loader-logo-animation">
            <img
              className="vx-loader-logo"
              src={ventrixLogo}
              alt="VentrixHire"
            />

            <div className="vx-loader-logo-shine" />
          </div>
        </div>

        <div className="vx-loader-progress">
          <div className="vx-loader-status-row">
            <span className="vx-loader-status" role="status">
              {progress < 100 ? "Preparing your experience" : "Ready"}
            </span>

            <span className="vx-loader-percentage">{progress}%</span>
          </div>

          <div
            className="vx-loader-progress-track"
            role="progressbar"
            aria-label="Page loading"
            aria-valuenow={progress}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="vx-loader-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="vx-loader-footer">
            <span>VENTRIXHIRE</span>
            <span>BUILDING YOUR FUTURE</span>
          </div>
        </div>
      </main>
    </div>
  );
}
