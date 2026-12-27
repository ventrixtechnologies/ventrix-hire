import DashboardContent from "../components/Dashboard/CompanyDashboard/DashboardContent";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import DashboardTopbar from "../components/Dashboard/CompanyDashboard/DashboardTopbar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import useDashboard from "../components/Dashboard/CompanyDashboard/hooks/useDashboard";

function Dashboard() {
  const dashboard = useDashboard();

  return (
    <div className="dashboard-layout">
      <DashboardSidebar onLogout={dashboard.logout} />

      <div className="main-content">
        <DashboardTopbar
          profile={dashboard.profile}
          onLogout={dashboard.logout}
        />

        <DashboardContent
          profile={dashboard.profile}
          stats={dashboard.stats}
          recentCandidates={dashboard.recentCandidates}
          jobs={dashboard.jobs}
          metrics={dashboard.metrics}
          selectedJob={dashboard.selectedJob}
          setSelectedJob={dashboard.setSelectedJob}
          workflowLoading={dashboard.workflowLoading}
          workflowError={dashboard.workflowError}
        />
      </div>
    </div>
  );
}

export default Dashboard;
