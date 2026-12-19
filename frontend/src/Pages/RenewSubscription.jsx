import RenewSidebar from "../components/Dashboard/RenewSubscription/RenewSidebar";
import SubscriptionTopbar from "../components/Dashboard/Subscription/SubscriptionTopbar";
import SubscriptionContent from "../components/Dashboard/Subscription/SubscriptionContent";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Subscription/subscription.css";
function RenewSubscription() {
  return (
    <div className="dashboard-layout account-experience">
      <RenewSidebar />

      <div className="main-content subscription-page">
        <SubscriptionTopbar />
        <SubscriptionContent />
      </div>
    </div>
  );
}

export default RenewSubscription;
