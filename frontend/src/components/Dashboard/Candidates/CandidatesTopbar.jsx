import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function CandidatesTopbar({ showSearch = true }) {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <Link to="/dashboard" className="back-btn">
              ← Back
            </Link>

            <div className="page-title">Candidates</div>
          </div>

          {showSearch && (
            <div className="search-wrap">
              <Search className="search-icon" aria-hidden="true" size={18} />
              <input
                id="candidateSearch"
                className="search-input"
                type="search"
                placeholder="Search candidates, emails, roles, or skills..."
                autoComplete="off"
                aria-label="Search candidates by name, email, role, or skills"
              />
            </div>
          )}

          <div className="nav-right">
            <NotificationsDropdown />
            <ProfileDropdown />
          </div>
        </div>
      </header>
    </>
  );
}

export default CandidatesTopbar;
