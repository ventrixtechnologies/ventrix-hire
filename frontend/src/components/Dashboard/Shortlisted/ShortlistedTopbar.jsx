import React from "react";

function ShortlistedTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="dashboard.html" className="back-btn">
              ← Back
            </a>
            <div className="page-title">Shortlisted Candidates</div>
          </div>

          <div className="search-wrap">
            <span className="search-icon">🔎</span>
            <input
              id="shortlistSearch"
              className="search-input"
              type="search"
              placeholder="Search shortlisted candidates..."
            />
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

                <a href="company-profile.html" className="profile-item">
                  <span>🏢</span> Company Profile
                </a>

                <a href="settings.html" className="profile-item">
                  <span>⚙️</span> Settings
                </a>

                <a href="index.html" className="profile-item profile-logout">
                  <span>↪</span> Logout
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="notification-panel" id="notificationPanel">
        <div className="notification-header">
          <strong>Notifications</strong>
          <button id="markNotificationsRead" type="button">
            Mark all as read
          </button>
        </div>
        <div
          className="notification-empty"
          id="notificationEmpty"
          style={{ display: "block" }}
        >
          No notifications available yet
        </div>
      </div>
    </>
  );
}

export default ShortlistedTopbar;
