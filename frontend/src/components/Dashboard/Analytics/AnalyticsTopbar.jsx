import { Link } from "react-router-dom";

function AnalyticsTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <Link to="/dashboard" className="back-btn">
              ← Back
            </Link>
            <div className="page-title">Analytics</div>
          </div>

          <div className="nav-right">
            <button
              className="icon-btn"
              id="notificationButton"
              title="Notifications"
            >
              🔔
            </button>

            <div className="profile-wrap">
              <button className="avatar-btn" id="profileButton" title="Profile">
                VC
              </button>

              <div className="profile-panel" id="profilePanel">
                <div className="profile-header">
                  <div className="profile-avatar">VC</div>
                  <div>
                    <strong>VentrixCarros</strong>
                    <span>Company Account</span>
                  </div>
                </div>

                <div className="profile-divider"></div>

                <Link to="/company-profile" className="profile-item">
                  <span>🏢</span> Company Profile
                </Link>

                <Link to="/settings" className="profile-item">
                  <span>⚙️</span> Settings
                </Link>

                <Link
                  to="/login"
                  className="profile-item profile-logout"
                  onClick={() => {
                    localStorage.removeItem("ventrixcarrosToken");
                    localStorage.removeItem("ventrixcarrosUser");
                  }}
                >
                  <span>↪</span> Logout
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="notification-panel" id="notificationPanel">
        <div className="notification-header">
          <strong>Notifications</strong>
        </div>
        <div className="notification-empty" style={{ display: "block" }}>
          No notifications available yet
        </div>
      </div>
    </>
  );
}

export default AnalyticsTopbar;
