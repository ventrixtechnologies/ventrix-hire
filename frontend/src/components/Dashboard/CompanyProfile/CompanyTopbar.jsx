import React from "react";

function CompanyTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          {/* Left Section */}
          <div className="topbar-left">
            <a href="dashboard.html" className="back-btn">
              ← Back
            </a>

            <div className="page-title">Company Profile</div>
          </div>

          {/* Search */}
          <div className="search-wrap">
            <span className="search-icon">🔎</span>

            <input
              className="search-input"
              type="text"
              placeholder="Search settings, profile..."
              aria-label="Search settings and profile"
            />
          </div>

          {/* Right Section */}
          <div className="nav-right">
            <button
              className="icon-btn"
              id="notificationButton"
              type="button"
              title="Notifications"
              aria-label="Notifications"
            >
              🔔
            </button>

            {/* Profile Dropdown */}
            <div className="profile-wrap">
              <button
                className="avatar-btn"
                id="profileButton"
                type="button"
                title="Company profile"
                aria-label="Open company profile menu"
              >
                <span id="profileInitials">KH</span>
              </button>

              <div className="profile-panel" id="profilePanel">
                <div className="profile-header">
                  <div className="profile-avatar">
                    <span id="profilePanelInitials">VC</span>
                  </div>

                  <div>
                    <strong>VentrixCarros</strong>
                    <span>Company Account</span>
                  </div>
                </div>

                <div className="profile-divider"></div>

                <a href="company-profile.html" className="profile-item">
                  <span>🏢</span>
                  Company Profile
                </a>

                <a href="settings.html" className="profile-item">
                  <span>⚙️</span>
                  Settings
                </a>

                <a href="index.html" className="profile-item profile-logout">
                  <span>↪</span>
                  Logout
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Notification Panel */}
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

export default CompanyTopbar;
