import { BrowserRouter, Routes, Route } from "react-router-dom";
import RequireAccess from "./components/Access/RequireAccess";

import Signup from "./Pages/Signup";
import Login from "./Pages/Login";
import ForgotPassword from "./Pages/ForgotPassword";
import Home from "./Pages/Home";
import Payment from "./Pages/Payment";
import VerifyCompany from "./Pages/VerifyCompany";

import Dashboard from "./Pages/Dashboard";
import AiRecruitmentDB from "./Pages/AiRecruitmentDB";
import CandidatesDB from "./Pages/CandidatesDB";
import TalentDB from "./Pages/TalentDB";
import JobsDB from "./Pages/JobsDB";
import ApplicationDB from "./Pages/ApplicationDB";
import ShortlistedDB from "./Pages/ShortlistedDB";
import InterviewDB from "./Pages/InterviewDB";
import AnalyticsDB from "./Pages/AnalyticsDB";
import SubscriptionDB from "./Pages/SubscriptionDB";
import CompanyProfileDB from "./Pages/CompanyProfileDB";
import SettingDB from "./Pages/SettingDB";
import CustomerSupportDB from "./Pages/CustomerSupportDB";
import SubscriptionExpiredPage from "./Pages/SubscriptionExpiredPage";
import JobDetailsDB from "./Pages/JobDetailsDB";
import JobPosting from "./Pages/JobPosting";
import RenewSubscription from "./Pages/RenewSubscription";
import TermsAndConditions from "./Pages/TermsAndConditions";
// Old links such as /jobs.html open the matching page.
import LegacyHtmlRedirect from "./Pages/LegacyHtmlRedirect";
// Floating AI assistant shown on every recruiter dashboard page.
import AiAssistant from "./components/AiAssistant/AiAssistant";
import MetaPixelRouteTracker from "./components/MetaPixelRouteTracker";
import PageMeta from "./components/PageMeta";

function App() {
  return (
    <BrowserRouter>
      <MetaPixelRouteTracker />
      <PageMeta />
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/verify-company" element={<VerifyCompany />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="/terms" element={<TermsAndConditions />} />

        {/* Recruiter pages: need a verified company and a plan */}
        <Route element={<RequireAccess />}>
          {/* Dashboard */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/ai-recruitment" element={<AiRecruitmentDB />} />
          <Route path="/airecruitment" element={<AiRecruitmentDB />} />

          {/* Jobs */}
          <Route path="/jobs" element={<JobsDB />} />
          <Route path="/job-posting" element={<JobPosting />} />
          <Route path="/job-details/:id" element={<JobDetailsDB />} />

          {/* Other Dashboard Pages */}
          <Route path="/all-candidates" element={<TalentDB />} />
          <Route path="/candidates" element={<CandidatesDB />} />
          <Route path="/applications" element={<ApplicationDB />} />
          <Route path="/shortlisted" element={<ShortlistedDB />} />
          <Route path="/interviews" element={<InterviewDB />} />
          <Route path="/analytics" element={<AnalyticsDB />} />
          <Route path="/subscription" element={<SubscriptionDB />} />
          <Route path="/company-profile" element={<CompanyProfileDB />} />
          <Route path="/settings" element={<SettingDB />} />
          <Route path="/customer-support" element={<CustomerSupportDB />} />
        </Route>

        {/* Subscription */}
        <Route
          path="/subscription-expired"
          element={<SubscriptionExpiredPage />}
        />
        <Route path="/renew-subscription" element={<RenewSubscription />} />
        <Route path="*" element={<LegacyHtmlRedirect />} />
      </Routes>
      <AiAssistant />
    </BrowserRouter>
  );
}

export default App;
