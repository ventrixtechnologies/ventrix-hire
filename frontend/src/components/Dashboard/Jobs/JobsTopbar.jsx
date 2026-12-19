
import NotificationsDropdown from "../NotificationsDropdown";
import ProfileDropdown from "../ProfileDropdown";

function JobsTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="/dashboard" className="back-btn">
              ← Back
            </a>
            <div className="page-title">Jobs</div>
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

export default JobsTopbar