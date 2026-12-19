import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import CandidatesContent from "../components/Dashboard/Candidates/CandidatesContent";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/Candidates/candidates.css";
import CandidatesTopbar from "../components/Dashboard/Candidates/CandidatesTopbar";
import CondidatesDetailes from "../components/Dashboard/Candidates/CandidatesDetails";

function CandidatesDB() {
  const { pathname, search } = useLocation();
  const searchParams = new URLSearchParams(search);
  const showCandidateDetails =
    searchParams.has("applicationId") || searchParams.has("id");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return (
    <div className="dashboard-layout candidates-page">
      <DashboardSidebar />
      <div className="main-content">
        <CandidatesTopbar showSearch={!showCandidateDetails} />
        {showCandidateDetails ? (
          <section className="candidate-details-page">
            <CondidatesDetailes />
          </section>
        ) : (
          <CandidatesContent />
        )}
      </div>
    </div>
  );
}

export default CandidatesDB;
