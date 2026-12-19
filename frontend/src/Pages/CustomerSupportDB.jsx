import SupportContent from "../components/Dashboard/CustomerSupport/SupportContent";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/CustomerSupport/support.css";
function CustomerSupportDB() {
  return (
    <>
      <div className="dashboard-layout">
        <DashboardSidebar />
        <div className="main-content no-topbar">
          <SupportContent />
        </div>
      </div>
    </>
  );
}

export default CustomerSupportDB;
