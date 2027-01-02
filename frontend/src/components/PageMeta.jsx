import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE = "https://www.ventrixhire.com";
const DEFAULT_TITLE = "VentrixHire | AI Recruitment Platform for Companies";
const DEFAULT_DESCRIPTION =
  "VentrixHire is an AI-powered recruitment platform that helps companies post jobs, screen candidates automatically and hire faster.";

// Title and description for each public page. Dashboard pages share one
// title per section and are kept out of search results by robots.txt.
const PAGES = {
  "/": { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  "/signup": {
    title: "Create your company account | VentrixHire",
    description: "Sign up in two minutes, verify your company with your GSTIN and start posting jobs with AI screening.",
  },
  "/login": {
    title: "Log in | VentrixHire",
    description: "Log in to your VentrixHire company dashboard to manage jobs, applicants and interviews.",
  },
  "/forgot-password": {
    title: "Reset your password | VentrixHire",
    description: "Get a code by email and choose a new password for your VentrixHire account.",
  },
  "/dashboard": { title: "Dashboard | VentrixHire" },
  "/ai-recruitment": { title: "AI Recruitment | VentrixHire" },
  "/jobs": { title: "Jobs | VentrixHire" },
  "/job-posting": { title: "Post a job | VentrixHire" },
  "/candidates": { title: "Candidates | VentrixHire" },
  "/all-candidates": { title: "All candidates | VentrixHire" },
  "/applications": { title: "Applications | VentrixHire" },
  "/shortlisted": { title: "Shortlisted | VentrixHire" },
  "/interviews": { title: "Interviews | VentrixHire" },
  "/analytics": { title: "Analytics | VentrixHire" },
  "/subscription": { title: "Subscription | VentrixHire" },
  "/company-profile": { title: "Company profile | VentrixHire" },
  "/settings": { title: "Settings | VentrixHire" },
  "/customer-support": { title: "Customer support | VentrixHire" },
  "/payment": { title: "Choose your plan | VentrixHire" },
  "/verify-company": { title: "Verify your company | VentrixHire" },
  "/terms-and-conditions": {
    title: "Terms and Conditions | VentrixHire",
    description: "Read the VentrixHire Terms and Conditions for employers, recruiters and candidates using our AI recruitment platform.",
  },
  "/terms": {
    title: "Terms and Conditions | VentrixHire",
    description: "Read the VentrixHire Terms and Conditions for employers, recruiters and candidates using our AI recruitment platform.",
  },
};

function setMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

export default function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = PAGES[pathname];
    // Detail pages (job and candidate) set their own title.
    if (!page) return;

    const description = page.description || DEFAULT_DESCRIPTION;
    const url = SITE + (pathname === "/" ? "/" : pathname);

    document.title = page.title;
    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[property="og:title"]', "content", page.title);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[name="twitter:title"]', "content", page.title);
    setMeta('meta[name="twitter:description"]', "content", description);
    setMeta('link[rel="canonical"]', "href", url);
  }, [pathname]);

  return null;
}
