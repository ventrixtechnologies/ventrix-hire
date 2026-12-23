import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackPageView } from "../utils/metaPixel";

// Sends a PageView each time the page (route) changes.
export default function MetaPixelRouteTracker() {
  const location = useLocation();

  useEffect(() => {
    trackPageView();
  }, [location.pathname]);

  return null;
}
