import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import ShortlistedTopbar from "../components/Dashboard/Shortlisted/ShortlistedTopbar";
import ShortlistedContent from "../components/Dashboard/Shortlisted/shortlistedContent";
import "../components/Dashboard/Shortlisted/shortlisted.css";
function ShortlistedDB() {
  return (
    <>
      <div className="dashboard-layout applications-page">
        <DashboardSidebar />
        <div className="main-content">
          <ShortlistedTopbar />
          <ShortlistedContent />
        </div>
      </div>
    </>
  );
}

export default ShortlistedDB;
