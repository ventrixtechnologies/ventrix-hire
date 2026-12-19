import { NavLink } from "react-router-dom";
import ventrixLogo from "../../../assets/ventrix-logo-mark.png";

/* Shared icon wrapper: all SVG attributes use camelCase for JSX */
function Icon({ children }) {
  return (
    <span className="nav-icon">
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

/* IMPORTANT: the `to` paths must match the routes in your router */
const MAIN_LINKS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
  },
  {
    to: "/ai-recruitment",
    label: "AI Recruitment",
    icon: (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        <path d="M19 5l1 1" />
        <path d="M20 4l-1 1" />
      </>
    ),
  },
  {
    to: "/jobs",
    label: "Jobs",
    icon: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M3 12h18" />
        <path d="M10 12v2h4v-2" />
      </>
    ),
  },
  {
    to: "/candidates",
    label: "Candidates",
    icon: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16 15a5 5 0 0 1 5 5" />
      </>
    ),
  },
  {
    to: "/applications",
    label: "Applications",
    icon: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 3v3h6V3" />
        <path d="M8 12l2 2 4-4" />
      </>
    ),
  },
  {
    to: "/shortlisted",
    label: "Shortlisted",
    icon: (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        <path d="M19 3l.6 1.2L21 4.4l-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2L19 3z" />
      </>
    ),
  },
  {
    to: "/interviews",
    label: "Interviews",
    icon: (
      <>
        <rect x="8" y="3" width="8" height="12" rx="4" />
        <path d="M5 11a7 7 0 0 0 14 0" />
        <path d="M12 18v3" />
        <path d="M9 21h6" />
      </>
    ),
  },
  {
    to: "/analytics",
    label: "Analytics",
    icon: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h17" />
        <path d="M7 15l4-4 3 2 5-6" />
        <path d="M16 7h3v3" />
      </>
    ),
  },
];

const ACCOUNT_LINKS = [
  {
    to: "/subscription",
    label: "Subscription",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18" />
        <path d="M7 15h4" />
      </>
    ),
  },
  {
    to: "/company-profile",
    label: "Company Profile",
    icon: (
      <>
        <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
        <path d="M2 21h20" />
        <path d="M8 7h2" />
        <path d="M8 11h2" />
        <path d="M8 15h2" />
        <path d="M16 9h2" />
        <path d="M16 13h2" />
        <path d="M16 17h2" />
      </>
    ),
  },
  {
    to: "/settings",
    label: "Settings",
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V20h-2.6v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1A1.7 1.7 0 0 0 8 15a1.7 1.7 0 0 0-1.6-1H6v-2.6h.4A1.7 1.7 0 0 0 8 10a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V5H15v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.4V14h-.4a1.7 1.7 0 0 0-1.6 1z" />
      </>
    ),
  },
  {
    to: "/customer-support",
    label: "Customer Support",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
        <path d="M12 17h.01" />
      </>
    ),
  },
];

function JobsSidebar() {
  const handleLogout = () => {
    // Clear your auth data here, for example:
    // localStorage.removeItem("token");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img src={ventrixLogo} alt="VentrixCarros Logo" />
        <span>VENTRIXCARROS</span>
      </div>

      <nav className="nav-list">
        {MAIN_LINKS.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} className="nav-item">
            <Icon>{icon}</Icon>
            {label}
          </NavLink>
        ))}

        <div className="nav-section">
          <div className="nav-section-title">Account</div>

          {ACCOUNT_LINKS.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className="nav-item">
              <Icon>{icon}</Icon>
              {label}
            </NavLink>
          ))}

          <NavLink
            to="/"
            className="nav-item"
            id="logoutLink"
            onClick={handleLogout}
          >
            <Icon>
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </Icon>
            Logout
          </NavLink>
        </div>
      </nav>
    </aside>
  );
}

export default JobsSidebar;
