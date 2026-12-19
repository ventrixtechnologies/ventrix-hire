import React from "react";
import { ArrowLeft, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function CompanyTopbar() {
  const location = useLocation();
  const backPath =
    new URLSearchParams(location.search).get("from") === "renew-subscription"
      ? "/renew-subscription"
      : "/dashboard";

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          {/* Left Section */}
          <div className="topbar-left">
            <a href={backPath} className="back-btn">
              <ArrowLeft aria-hidden="true" size={16} />
              Back
            </a>

            <div className="page-title">Company Profile</div>
          </div>

          {/* Search */}
          <div className="search-wrap">
            <Search className="search-icon" aria-hidden="true" size={18} />

            <input
              className="search-input"
              type="search"
              placeholder="Search settings, profile..."
              aria-label="Search settings and profile"
            />
          </div>

          {/* Right Section */}
          <div className="nav-right">
            <NotificationsDropdown />
            <ProfileDropdown />
          </div>
        </div>
      </header>
    </>
  );
}

export default CompanyTopbar;
