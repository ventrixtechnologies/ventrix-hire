import { NavLink, useNavigate } from "react-router-dom";
import { CreditCard, LifeBuoy, LogOut } from "lucide-react";
import ventrixLogo from "../../../assets/ventrix-logo-mark.png";

function SidebarIcon({ icon: Icon }) {
  return (
    <span className="nav-icon" aria-hidden="true">
      <Icon size={19} strokeWidth={1.9} />
    </span>
  );
}

function RenewSidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    navigate("/login");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img
          src={ventrixLogo}
          alt="VentrixCarros Logo"
        />
      </div>

      <nav className="nav-list">
        <div className="nav-section">
          <div className="nav-section-title">Account</div>

          <NavLink to="/renew-subscription" className="nav-item">
            <SidebarIcon icon={CreditCard} />
            Subscription
          </NavLink>

          <NavLink to="/customer-support" className="nav-item">
            <SidebarIcon icon={LifeBuoy} />
            Customer Support
          </NavLink>

          <button
            type="button"
            className="nav-item sidebar-logout"
            id="sidebarLogout"
            onClick={handleLogout}
          >
            <SidebarIcon icon={LogOut} />
            Logout
          </button>
        </div>
      </nav>
    </aside>
  );
}

export default RenewSidebar;
