import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ventrixLogo from "../assets/ventrix-logo-mark.png";
import Footer from "../home/Footer";
import {
  TERMS_UPDATED,
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_CONTACT,
  TERMS_CLOSING,
} from "../components/Terms/termsContent";
import "../components/Terms/terms.css";

function TermsAndConditions() {
  const navigate = useNavigate();
  const contactNumber = TERMS_SECTIONS.length + 1;

  return (
    <div className="terms-page">
      <header className="terms-header">
        <div className="terms-wrap terms-header-inner">
          <a href="/" aria-label="VentrixHire home">
            <img src={ventrixLogo} alt="VentrixHire logo" className="terms-logo" />
          </a>
          <button type="button" className="terms-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Back
          </button>
        </div>
      </header>

      <section className="terms-hero">
        <div className="terms-wrap">
          <h1>Terms and Conditions</h1>
          <p className="terms-updated">Last updated: {TERMS_UPDATED}</p>
          <p className="terms-intro">{TERMS_INTRO}</p>
        </div>
      </section>

      <main className="terms-wrap terms-layout">
        <nav className="terms-toc" aria-label="On this page">
          <h2>On this page</h2>
          <ol>
            {TERMS_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
            <li>
              <a href="#contact">Contact</a>
            </li>
          </ol>
        </nav>

        <article className="terms-card">
          {TERMS_SECTIONS.map((s, i) => (
            <section key={s.id} id={s.id} className="terms-section">
              <h2>
                {i + 1}. {s.title}
              </h2>
              {s.body.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </section>
          ))}

          <section id="contact" className="terms-section">
            <h2>{contactNumber}. Contact</h2>
            <p>{TERMS_CONTACT.name}</p>
            <p>
              Website: <a href={TERMS_CONTACT.website}>{TERMS_CONTACT.website}</a>
              <br />
              Email: <a href={`mailto:${TERMS_CONTACT.email}`}>{TERMS_CONTACT.email}</a>
              <br />
              Location: {TERMS_CONTACT.location}
            </p>
          </section>

          <p className="terms-closing">{TERMS_CLOSING}</p>
        </article>
      </main>

      <Footer />
    </div>
  );
}

export default TermsAndConditions;
