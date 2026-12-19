import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ventrixLogo from "../assets/ventrix-logo-mark.png";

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
        <div className="container header-inner">
          {/* Logo */}
          <div className="brand">
            <Link to="/" onClick={closeMenu}>
              <img
                src={ventrixLogo}
                alt="VentrixCarros Logo"
                className="brand-logo"
              />
            </Link>
          </div>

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
