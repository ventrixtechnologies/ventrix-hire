import { Link } from "react-router-dom";

function CandidatesTopbar() {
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

          {/* Candidate Search */}
          <div className="search-wrap">
            <span className="search-icon">🔎</span>

            <input
              id="candidateSearch"
              className="search-input"
              type="search"
              placeholder="Search candidates by name, email, skill, or role..."
              autoComplete="off"
              aria-label="Search candidates"
            />
          </div>

          <div className="nav-right">
            <button
              type="button"
              className="icon-btn"
              id="notificationButton"
              title="Notifications"
              aria-label="Notifications"
            >
              🔔
            </button>

            <div className="profile-wrap">
              <button
                type="button"
                className="avatar-btn"
                id="profileButton"
                title="Profile"
              >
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

                <div className="profile-divider" />

                <Link to="/company-profile" className="profile-item">
                  <span>🏢</span> Company Profile
                </Link>

                <Link to="/settings" className="profile-item">
                  <span>⚙️</span> Settings
                </Link>

                <Link to="/" className="profile-item profile-logout">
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

          <button type="button" id="markNotificationsRead">
            Mark all as read
          </button>
        </div>

        <div className="notification-item unread">
          <div className="notification-icon">👤</div>
        </div>

        <div className="notification-item">
          <div className="notification-icon">🎤</div>
        </div>

        <div className="notification-item">
          <div className="notification-icon">⭐</div>
        </div>

        <div className="notification-empty" id="notificationEmpty">
          No new notifications
        </div>
      </div>
    </>
  );
}

export default CandidatesTopbar;
