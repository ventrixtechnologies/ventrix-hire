import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import SubscriptionContent from "../components/Dashboard/Subscription/SubscriptionContent";
import SubscriptionTopbar from "../components/Dashboard/Subscription/SubscriptionTopbar";
import "../components/Dashboard/Subscription/subscription.css";
function SubscriptionDB() {
  return (
    <>
      <div className="dashboard-layout">
        <DashboardSidebar />
        <div className="main-content subscription-page">
          <SubscriptionTopbar />
          <SubscriptionContent />
        </div>
      </div>
    </>
  );
}

export default SubscriptionDB;
