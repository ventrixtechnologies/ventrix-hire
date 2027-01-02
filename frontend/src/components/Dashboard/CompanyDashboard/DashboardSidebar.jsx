import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import ventrixLogo from "../../../assets/ventrix-logo-light.png";
import "./mobileSidebar.css";

function SidebarIcon({ children }) {
  return (
    <span className="nav-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
  );
}

function Sidebar() {
  const navigate = useNavigate();
  // On phones the menu is a drawer that slides in from the left.
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => event.key === "Escape" && setMenuOpen(false);
    const closeOnWide = () => window.innerWidth > 640 && setMenuOpen(false);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnWide);
    document.documentElement.classList.add("hire-menu-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnWide);
      document.documentElement.classList.remove("hire-menu-open");
    };
  }, [menuOpen]);

  const handleLogout = () => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    navigate("/login");
  };

  return (
    <aside className={`sidebar${menuOpen ? " is-menu-open" : ""}`}>
      <div className="sidebar-brand">
        <button
          type="button"
          className="sidebar-menu-toggle"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="hireSidebarMenu"
          onClick={() => setMenuOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <img
          src={ventrixLogo}
          alt="VentrixHire Logo"
        />
      </div>

      {menuOpen && (
        <div
          className="sidebar-menu-backdrop"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <nav
        className="nav-list"
        id="hireSidebarMenu"
        onClick={(event) => {
          if (event.target.closest("a")) setMenuOpen(false);
        }}
      >
        <div className="sidebar-drawer-head">
          <img src={ventrixLogo} alt="" />
          <button
            type="button"
            className="sidebar-menu-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            ×
          </button>
        </div>

        <NavLink to="/dashboard" className="nav-item">
          <SidebarIcon>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </SidebarIcon>
          Dashboard
        </NavLink>

        <NavLink to="/ai-recruitment" className="nav-item">
          <SidebarIcon>
            <path d="M12 3v3" />
            <path d="M7.5 7.5 5.4 5.4" />
            <path d="M16.5 7.5l2.1-2.1" />
            <circle cx="12" cy="12" r="5" />
            <path d="M9 20h6" />
          </SidebarIcon>
          AI Recruitment
        </NavLink>

        <NavLink to="/jobs" className="nav-item">
          <SidebarIcon>
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <path d="M3 12h18" />
          </SidebarIcon>
          Jobs
        </NavLink>

        <NavLink to="/all-candidates" className="nav-item">
          <SidebarIcon>
            <circle cx="11" cy="11" r="6" />
            <path d="M20 20l-4.2-4.2" />
            <circle cx="11" cy="9.5" r="2" />
            <path d="M7.8 14.5a3.6 3.6 0 0 1 6.4 0" />
          </SidebarIcon>
          All candidates
        </NavLink>

        <NavLink to="/candidates" className="nav-item">
          <SidebarIcon>
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20v-2a6 6 0 0 1 12 0v2" />
            <circle cx="17" cy="9" r="2.5" />
            <path d="M16 15a5 5 0 0 1 5 5" />
          </SidebarIcon>
          Candidates
        </NavLink>

        <NavLink to="/applications" className="nav-item">
          <SidebarIcon>
            <rect x="5" y="3" width="14" height="18" rx="2" />
            <path d="M9 3v3h6V3" />
            <path d="M8 13l2 2 5-5" />
          </SidebarIcon>
          Applications
        </NavLink>

        <NavLink to="/shortlisted" className="nav-item">
          <SidebarIcon>
            <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z" />
          </SidebarIcon>
          Shortlisted
        </NavLink>

        <NavLink to="/interviews" className="nav-item">
          <SidebarIcon>
            <rect x="8" y="3" width="8" height="12" rx="4" />
            <path d="M5 11a7 7 0 0 0 14 0" />
            <path d="M12 18v3M9 21h6" />
          </SidebarIcon>
          Interviews
        </NavLink>

        <NavLink to="/analytics" className="nav-item">
          <SidebarIcon>
            <path d="M4 19V5M4 19h17" />
            <path d="m7 15 4-4 3 2 5-6" />
          </SidebarIcon>
          Analytics
        </NavLink>

        <div className="nav-section">
          <div className="nav-section-title">Account</div>

          <NavLink to="/subscription" className="nav-item">
            <SidebarIcon>
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 10h18M7 15h4" />
            </SidebarIcon>
            Subscription
          </NavLink>

          <NavLink to="/company-profile" className="nav-item">
            <SidebarIcon>
              <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20" />
              <path d="M8 7h2M8 11h2M8 15h2M16 9h2M16 13h2" />
            </SidebarIcon>
            Company Profile
          </NavLink>

          <NavLink to="/settings" className="nav-item">
            <SidebarIcon>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1m0-14.2L17 7m-10 10-2.1 2.1" />
            </SidebarIcon>
            Settings
          </NavLink>

          <NavLink to="/customer-support" className="nav-item">
            <SidebarIcon>
              <circle cx="12" cy="12" r="10" />
              <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
            </SidebarIcon>
            Customer Support
          </NavLink>

          <button
            type="button"
            className="nav-item sidebar-logout"
            id="sidebarLogout"
            onClick={handleLogout}
          >
            <SidebarIcon>
              <path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </SidebarIcon>
            Logout
          </button>
        </div>
      </nav>
    </aside>
  );
}

export default Sidebar;
