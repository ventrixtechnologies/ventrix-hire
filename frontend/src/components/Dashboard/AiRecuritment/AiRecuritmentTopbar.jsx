import React from "react";
import { Search } from "lucide-react";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function AiRecuritmentTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="/dashboard" className="back-btn">
              ← Back
            </a>
            <div className="page-title">AI Recruitment</div>
          </div>

          <div className="search-wrap">
            <Search className="search-icon" aria-hidden="true" size={18} />
            <input
              className="search-input"
              id="aiSearch"
              type="search"
              placeholder="Search AI features, jobs, candidates..."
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

export default AiRecuritmentTopbar;
