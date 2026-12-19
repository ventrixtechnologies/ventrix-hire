import NotificationsDropdown from "../NotificationsDropdown";
import { ArrowLeft, Search } from "lucide-react";
import ProfileDropdown from "../ProfileDropdown";

function SubscriptionTopbar() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a href="/dashboard" className="back-btn">
              <ArrowLeft aria-hidden="true" size={16} />
              Back
            </a>
            <div className="page-title">Subscription</div>
          </div>

          <div className="search-wrap">
            <Search className="search-icon" aria-hidden="true" size={18} />
            <input
              className="search-input"
              type="search"
              placeholder="Search billing, invoices..."
              aria-label="Search billing and invoices"
            />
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

export default SubscriptionTopbar;
