import SettingContent from "../components/Dashboard/Setting/SettingContent";
import SettingTopbar from "../components/Dashboard/Setting/SettingTopbar";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";

import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Setting/Setting.css";

function SettingDB() {
  return (
    <div className="dashboard-layout">
      <DashboardSidebar />

      <div className="main-content settings-page">
        <SettingTopbar />
        <SettingContent />
      </div>
    </div>
  );
}

export default SettingDB;
