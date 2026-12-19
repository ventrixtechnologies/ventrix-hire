import { Link } from "react-router-dom";
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function DashboardTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <Link to="/" className="back-btn">
              ← Back
            </Link>

            <div className="page-title">Company Dashboard</div>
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

export default DashboardTopbar;
