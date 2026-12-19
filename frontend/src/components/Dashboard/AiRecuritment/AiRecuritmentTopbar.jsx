import React from "react";

function AiRecuritmentTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="dashboard.html" className="back-btn">
              ← Back
            </a>
            <div className="page-title">AI Recruitment</div>
          </div>

          <div className="search-wrap">
            <span className="search-icon">🔎</span>
            <input
              className="search-input"
              id="aiSearch"
              type="text"
              placeholder="Search AI features, jobs, candidates..."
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

        <div className="notification-empty" id="notificationEmpty">
          No new notifications
        </div>
      </div>
    </>
  );
}

export default AiRecuritmentTopbar;
