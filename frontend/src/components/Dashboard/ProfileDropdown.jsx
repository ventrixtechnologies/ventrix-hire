import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Building2, LogOut, Settings2 } from "lucide-react";
import { getStoredProfile } from "./profileUtils";

export default function ProfileDropdown() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [profile, setProfile] = useState(getStoredProfile);
  const containerRef = useRef(null);
  const isRenewalFlow =
    location.pathname === "/renew-subscription" ||
    new URLSearchParams(location.search).get("from") === "renew-subscription";
  const companyProfilePath = isRenewalFlow
    ? "/company-profile?from=renew-subscription"
    : "/company-profile";
  const settingsPath = isRenewalFlow
    ? "/settings?from=renew-subscription"
    : "/settings";

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const toggleMenu = () => {
    setProfile(getStoredProfile());
    setIsOpen((open) => !open);
  };

  const handleLogout = () => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    setIsOpen(false);
  };

  return (
    <div className="profile-wrap" ref={containerRef}>
      <button
        type="button"
        className="avatar-btn"
        id="profileButton"
        title="Profile"
        aria-label="Open profile menu"
        aria-expanded={isOpen}
        aria-controls="profilePanel"
        onClick={toggleMenu}
      >
        {profile?.initials || "VC"}
      </button>

      <div
        className={`profile-panel${isOpen ? " show" : ""}`}
        id="profilePanel"
        aria-labelledby="profileButton"
        hidden={!isOpen}
      >
        <div className="profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {profile?.initials || "VC"}
          </div>

          <div className="profile-user-details">
            <strong>{profile?.name || "User"}</strong>
            <span>{profile?.email || "Email not available"}</span>
          </div>
        </div>

        <div className="profile-divider" />

        <Link
          to={companyProfilePath}
          className="profile-item"
          onClick={() => setIsOpen(false)}
        >
          <Building2 aria-hidden="true" size={17} />
          Company Profile
        </Link>

        <Link
          to={settingsPath}
          className="profile-item"
          onClick={() => setIsOpen(false)}
        >
          <Settings2 aria-hidden="true" size={17} />
          Settings
        </Link>

        <Link
          to="/login"
          className="profile-item profile-logout"
          onClick={handleLogout}
        >
          <LogOut aria-hidden="true" size={17} />
          Logout
        </Link>
      </div>
    </div>
  );
}
