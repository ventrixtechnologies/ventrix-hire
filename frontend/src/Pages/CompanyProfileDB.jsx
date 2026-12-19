import { useLocation } from "react-router-dom";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import RenewSidebar from "../components/Dashboard/RenewSubscription/RenewSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import CompanyContent from "../components/Dashboard/CompanyProfile/CompanyContent";
import CompanyTopbar from "../components/Dashboard/CompanyProfile/CompanyTopbar";
import "../components/Dashboard/CompanyProfile/companyprofile.css";
function CompanyProfileDB() {
  const location = useLocation();
  const isRenewalFlow =
    new URLSearchParams(location.search).get("from") === "renew-subscription";

  return (
    <>
      <div className="dashboard-layout account-experience">
        {isRenewalFlow ? <RenewSidebar /> : <DashboardSidebar />}
        <div className="main-content">
          <CompanyTopbar />
          <CompanyContent />
        </div>
      </div>
    </>
  );
}

export default CompanyProfileDB;
