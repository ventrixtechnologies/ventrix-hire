import { Link } from "react-router-dom";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function ApplicationTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <Link to="/dashboard" className="back-btn">
              ← Back
            </Link>
            <div className="page-title">Applications</div>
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

export default ApplicationTopbar;
