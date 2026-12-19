import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function InterviewTopbar() {
  const [searchQuery, setSearchQuery] = useState("");

  // Search
  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          {/* Left Section */}
          <div className="topbar-left">
            <Link to="/dashboard" className="back-btn">
              ← Back
            </Link>

            <div className="page-title">Interviews</div>
          </div>

          {/* Search */}
          <div className="search-wrap">
            <Search className="search-icon" aria-hidden="true" size={18} />

            <input
              id="interviewSearch"
              className="search-input"
              type="search"
              value={searchQuery}
              onChange={handleSearchChange}
              aria-label="Search interviews"
              placeholder="Search interviews by candidate or role..."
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

export default InterviewTopbar;
