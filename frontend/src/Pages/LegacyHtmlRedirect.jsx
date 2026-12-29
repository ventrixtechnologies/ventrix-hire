import { Navigate, useLocation } from "react-router-dom";
import NotFound from "./NotFound";

// Old links such as "dashboard.html" or "jobs.html?id=3" open the matching
// React page. Anything else that matches no route shows the Not Found page.
function LegacyHtmlRedirect() {
  const location = useLocation();
  const match = location.pathname.match(/^\/([a-z-]+)\.html$/i);

  if (!match) return <NotFound />;

  const name = match[1].toLowerCase();
  const path = name === "index" ? "/" : `/${name}`;

  return <Navigate to={`${path}${location.search}${location.hash}`} replace />;
}

export default LegacyHtmlRedirect;
