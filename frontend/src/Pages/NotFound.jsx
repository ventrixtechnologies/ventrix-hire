import { Link } from "react-router-dom";
import logo from "../assets/ventrix-logo-mark.png";
import "./NotFound.css";

// Shown for any address that matches no page.
function NotFound() {
  const loggedIn = Boolean(localStorage.getItem("ventrixcarrosToken"));

  return (
    <main className="not-found-page">
      <Link to="/" className="not-found-logo">
        <img src={logo} alt="Ventrix Hire" />
      </Link>
      <div className="not-found-card">
        <p className="not-found-code">404</p>
        <h1>Page not found</h1>
        <p>This page doesn't exist or has moved. Check the address, or go back to a page you know.</p>
        <div className="not-found-actions">
          <Link to={loggedIn ? "/dashboard" : "/"} className="not-found-primary">
            {loggedIn ? "Go to dashboard" : "Go to home page"}
          </Link>
          {!loggedIn && (
            <Link to="/login" className="not-found-secondary">
              Log in
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

export default NotFound;
