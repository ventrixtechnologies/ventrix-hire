import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import CompanyContent from "../components/Dashboard/CompanyProfile/CompanyContent";
import CompanyTopbar from "../components/Dashboard/CompanyProfile/CompanyTopbar";
import "../components/Dashboard/CompanyProfile/companyprofile.css";
function CompanyProfileDB() {
  return (
    <>
      <div className="dashboard-layout">
        <DashboardSidebar />
        <div className="main-content">
          <CompanyTopbar />
          <CompanyContent />
        </div>
      </div>
    </>
  );
}

export default CompanyProfileDB;
