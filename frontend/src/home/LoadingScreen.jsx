import React, { useEffect, useRef, useState } from "react";
import ventrixLogo from "../assets/ventrix-logo-mark.png";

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

  return (
    <div className={`vx-loader ${isClosing ? "vx-loader-hide" : ""}`}>
      <main className="vx-loader-content">
        {/* Animated Company Logo */}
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

        {/* Loading Progress */}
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
