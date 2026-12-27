import NotificationsDropdown from "./NotificationsDropdown";
import ProfileDropdown from "./ProfileDropdown";

// One top bar for every signed-in page. The sidebar already shows where you
// are, so the bar only holds notifications and the profile menu. On phones
// these two sit inside the navy menu bar (see calm.css).
function AppTopbar() {
  return (
    <header className="topbar topbar--app">
      <div className="container topbar-inner">
        <div className="topbar-left" />

        <div className="nav-right">
          <NotificationsDropdown />
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}

export default AppTopbar;
