import { useState } from "react";
import { Link } from "react-router-dom";

function InterviewTopbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
  };

  // Search
  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  // Profile dropdown
  const toggleProfile = () => {
    setShowProfile((previous) => !previous);
    setShowNotifications(false);
  };

  // Notification dropdown
  const toggleNotifications = () => {
    setShowNotifications((previous) => !previous);
    setShowProfile(false);
  };

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          {/* Left Section */}
          <div className="topbar-left">
            <Link to="/dashboard" className="back-btn">
              ← Back
            </Link>

            <div className="page-title">Interviews</div>
          </div>

          {/* Search */}
          <div className="search-wrap">
            <span className="search-icon" aria-hidden="true">
              🔎
            </span>

            <input
              id="interviewSearch"
              className="search-input"
              type="search"
              value={searchQuery}
              onChange={handleSearchChange}
              aria-label="Search interviews"
              placeholder="Search interviews by candidate or role..."
            />
          </div>

          {/* Right Section */}
          <div className="nav-right">
            {/* Notifications */}
            <button
              className="icon-btn"
              id="notificationButton"
              type="button"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={showNotifications}
              onClick={toggleNotifications}
            >
              🔔
            </button>

            {/* Profile */}
            <div className="profile-wrap">
              <button
                className="avatar-btn"
                id="profileButton"
                type="button"
                title="Profile"
                aria-label="Company profile"
                aria-expanded={showProfile}
                onClick={toggleProfile}
              >
                VC
              </button>

              {showProfile && (
                <div className="profile-panel" id="profilePanel">
                  <div className="profile-header">
                    <div className="profile-avatar">VC</div>

                    <div>
                      <strong>VentrixCarros</strong>
                      <span>Company Account</span>
                    </div>
                  </div>

                  <div className="profile-divider"></div>

                  <Link
                    to="/company-profile"
                    className="profile-item"
                    onClick={() => setShowProfile(false)}
                  >
                    <span>🏢</span>
                    Company Profile
                  </Link>

                  <Link
                    to="/settings"
                    className="profile-item"
                    onClick={() => setShowProfile(false)}
                  >
                    <span>⚙️</span>
                    Settings
                  </Link>

                  <Link
                    to="/login"
                    className="profile-item profile-logout"
                    onClick={handleLogout}
                  >
                    <span>↪</span>
                    Logout
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Notification Panel */}
      {showNotifications && (
        <div className="notification-panel" id="notificationPanel">
          <div className="notification-header">
            <strong>Notifications</strong>

            <button
              id="markNotificationsRead"
              type="button"
              onClick={() => setShowNotifications(false)}
            >
              Mark all as read
            </button>
          </div>

          <div className="notification-empty" style={{ display: "block" }}>
            No notifications available yet
          </div>
        </div>
      )}
    </>
  );
}

export default InterviewTopbar;
