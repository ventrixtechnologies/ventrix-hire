import React from "react";
import { Search } from "lucide-react";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function ShortlistedTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="/dashboard" className="back-btn">
              ← Back
            </a>
            <div className="page-title">Shortlisted Candidates</div>
          </div>

          <div className="search-wrap">
            <Search className="search-icon" aria-hidden="true" size={18} />
            <input
              id="shortlistSearch"
              className="search-input"
              type="search"
              placeholder="Search shortlisted candidates..."
              aria-label="Search shortlisted candidates"
            />
          </div>

          <div className="nav-right">
            <NotificationsDropdown />
            <ProfileDropdown />
          </div>
        </div>
      </header>
    </>
  );
}

export default ShortlistedTopbar;
