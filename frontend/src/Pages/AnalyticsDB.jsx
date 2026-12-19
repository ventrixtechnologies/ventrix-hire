import AnalyticsContent from "../components/Dashboard/Analytics/AnalyticsContent";
import AnalyticsTopbar from "../components/Dashboard/Analytics/AnalyticsTopbar";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Analytics/analytics.css";

function AnalyticsDB() {
  return (
    <div className="dashboard-layout analytics-page">
      <DashboardSidebar />
      <div className="main-content">
        <AnalyticsTopbar />
        <AnalyticsContent />
      </div>
    </div>
  );
}

export default AnalyticsDB;
