import CandidatesContent from "../components/Dashboard/Candidates/CandidatesContent";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/Candidates/candidates.css";
import CandidatesTopbar from "../components/Dashboard/Candidates/CandidatesTopbar";
import CondidatesDetailes from "../components/Dashboard/Candidates/CandidatesDetails";

function CandidatesDB() {
  return (
    <div className="dashboard-layout candidates-page">
      <DashboardSidebar />
      <div className="main-content">
        <CandidatesTopbar />
        <CandidatesContent />
        <section className="candidate-details-page">
          <CondidatesDetailes />
        </section>
      </div>
    </div>
  );
}

export default CandidatesDB;
