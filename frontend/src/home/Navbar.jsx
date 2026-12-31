import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ventrixLogo from "../assets/ventrix-logo-mark.png";

// New Year 2027 theme. It hides itself from 1 February 2027.
const SHOW_NEW_YEAR = new Date() < new Date(2027, 1, 1);

function Navbar() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const goTo = (path) => {
    closeMenu();
    navigate(path);
  };

  // Close menu using Escape and lock body scrolling
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    let previousOverflow;

    if (menuOpen) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", onKeyDown);

      if (menuOpen) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [menuOpen]);

  // Close menu when resizing to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) {
        closeMenu();
      }
    };

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <header className="header">
        {/* New Year twinkles and gold line */}
        {SHOW_NEW_YEAR && (
          <div className="ny-decor" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${4 + i * 10}%`,
                  top: i % 2 ? "68%" : "8%",
                  animationDelay: `${(i % 5) * 0.4}s`,
                }}
              >
                ✦
              </span>
            ))}
          </div>
        )}

        <div className="container header-inner">
          {/* Logo */}
          <div className="brand">
            <Link to="/" onClick={closeMenu}>
              <img
                src={ventrixLogo}
                alt="VentrixHire Logo"
                className="brand-logo"
              />
            </Link>
          </div>

          {/* New Year 2027 greeting */}
          {SHOW_NEW_YEAR && (
            <div className="ny-greeting">
              <span className="ny-icon" aria-hidden="true">
                🎉
              </span>
              <span className="ny-text">
                <small>Happy New Year</small>
                <strong>2027</strong>
              </span>
              <span className="ny-spark" aria-hidden="true">
                ✨
              </span>
            </div>
          )}

          {/* Mobile menu button */}
          <button
            className={`menu-toggle ${menuOpen ? "active" : ""}`}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobileNav"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          {/* Navigation */}
          <nav
            className={`nav ${menuOpen ? "open" : ""}`}
            id="mobileNav"
            aria-hidden={menuOpen ? "false" : undefined}
          >
            <a href="#home" onClick={closeMenu}>
              Home
            </a>

            <a href="#features" onClick={closeMenu}>
              Features
            </a>

            <a href="#workflow" onClick={closeMenu}>
              How It Works
            </a>

            <a href="#about" onClick={closeMenu}>
              About Us
            </a>

            <a href="#pricing" onClick={closeMenu}>
              Pricing
            </a>

            <button
              type="button"
              className="nav-login"
              onClick={() => goTo("/login")}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => goTo("/signup")}
              className="btn btn-start"
            >
              Get started
            </button>
          </nav>
        </div>
      </header>

      {/* Background overlay */}
      <div
        className={`nav-overlay ${menuOpen ? "show" : ""}`}
        onClick={closeMenu}
        aria-hidden="true"
      />
    </>
  );
}

export default Navbar;
