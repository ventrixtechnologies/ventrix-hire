import { Link } from "react-router-dom";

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

                <Link to="/login" className="profile-item profile-logout">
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
          <button id="markNotificationsRead">Mark all as read</button>
        </div>

        <div className="notification-item unread">
          <div className="notification-icon">👤</div>
          <div>
            <strong>New application received</strong>
            <span>Rahul Sharma applied for Frontend Developer.</span>
            <small>10 minutes ago</small>
          </div>
        </div>

        <div className="notification-item">
          <div className="notification-icon">🎤</div>
          <div>
            <strong>Interview scheduled</strong>
            <span>Interview with Priya Nair is scheduled.</span>
            <small>1 hour ago</small>
          </div>
        </div>

        <div className="notification-item">
          <div className="notification-icon">⭐</div>
          <div>
            <strong>Candidate shortlisted</strong>
            <span>Arjun Mehta was shortlisted.</span>
            <small>2 hours ago</small>
          </div>
        </div>
      </div>
    </>
  );
}

export default ApplicationTopbar;
