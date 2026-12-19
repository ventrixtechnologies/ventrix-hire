import { useLocation } from "react-router-dom";
import SettingContent from "../components/Dashboard/Setting/SettingContent";
import SettingTopbar from "../components/Dashboard/Setting/SettingTopbar";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import RenewSidebar from "../components/Dashboard/RenewSubscription/RenewSidebar";

import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Setting/setting.css";

function SettingDB() {
  const location = useLocation();
  const isRenewalFlow =
    new URLSearchParams(location.search).get("from") === "renew-subscription";

  return (
    <div className="dashboard-layout account-experience">
      {isRenewalFlow ? <RenewSidebar /> : <DashboardSidebar />}

      <div className="main-content settings-page">
        <SettingTopbar />
        <SettingContent />
      </div>
    </div>
  );
}

export default SettingDB;
