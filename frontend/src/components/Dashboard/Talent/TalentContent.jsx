import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || ""
).replace(/\/+$/, "");

const PAGE_SIZE = 24;

const JOB_TYPES = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
  REMOTE: "Remote",
};

function initials(name) {
  return (
    String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "C"
  );
}

function fmtDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0;
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

// Phone numbers on the portal are usually saved without a country code.
// Dialers and WhatsApp then read the first digits as one (98... became +93),
// so Indian numbers get +91 unless a code is already there.
function telHref(phone) {
  const raw = String(phone || "").trim();
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (raw.startsWith("+")) return `tel:+${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  digits = digits.replace(/^0+/, "");
  if (digits.length === 10) return `tel:+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `tel:+${digits}`;
  return `tel:+${digits}`;
}

function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

// Photo blob URLs, kept for the session so cards and the profile share one download.
const photoCache = new Map();

function loadPhoto(id, request) {
  if (!photoCache.has(id)) {
    const p = request(`/${id}/photo`, true)
      .then((r) => r.blob())
      .then((b) => URL.createObjectURL(b))
      .catch(() => {
        photoCache.delete(id);
        return "";
      });
    photoCache.set(id, p);
  }
  return photoCache.get(id);
}

function Avatar({ id, name, hasPhoto, request, className = "candidate-avatar" }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    setSrc("");
    if (hasPhoto) loadPhoto(id, request).then((u) => active && setSrc(u));
    return () => {
      active = false;
    };
  }, [id, hasPhoto, request]);
  return src ? (
    <img className={`${className} talent-avatar-img`} src={src} alt="" />
  ) : (
    <div className={className}>{initials(name)}</div>
  );
}

function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function TalentContent() {
  const navigate = useNavigate();
  const token = localStorage.getItem("ventrixcarrosToken");

  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ candidates: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const q = useDebounced(search, 350);
  const s = useDebounced(skill, 350);
  const l = useDebounced(location, 350);

  const request = useCallback(
    async (path, asBlob = false) => {
      const response = await fetch(`${API_BASE_URL}/talent${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigate("/login", { replace: true });
        throw new Error("Please log in again.");
      }
      if (asBlob) {
        if (!response.ok) {
          const d = await response.json().catch(() => ({}));
          throw new Error(d.message || "Could not download the file.");
        }
        return response;
      }
      const d = await response.json().catch(() => ({}));
      if (!response.ok || d.success === false) {
        throw new Error(d.message || "Could not load candidates.");
      }
      return d;
    },
    [token, navigate],
  );

  useEffect(() => {
    setPage(1);
  }, [q, s, l]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (q.trim()) params.set("search", q.trim());
    if (s.trim()) params.set("skill", s.trim());
    if (l.trim()) params.set("location", l.trim());
    request(`?${params}`)
      .then((d) => {
        if (active) setData({ candidates: d.candidates || [], total: d.total || 0 });
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, s, l, page, request]);

  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const hasFilters = search || skill || location;

  return (
    <main className="page-wrap talent-main">
      <div className="container">
      <section className="page-head reveal-up">
        <div>
          <h1 className="page-heading">All candidates</h1>
          <p className="page-sub">
            Job seekers on VentrixCareerOS who let companies find their profile.
            Search by skill, role or location and open a profile to see their resume.
          </p>
        </div>
      </section>

      <section className="filters talent-filters reveal-up delay-2">
        <input
          className="filter-select candidate-search"
          type="search"
          placeholder="Search name, headline, role or skill"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search candidates"
        />
        <input
          className="filter-select"
          type="search"
          placeholder="Skill, e.g. React"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          aria-label="Filter by skill"
        />
        <input
          className="filter-select"
          type="search"
          placeholder="Location, e.g. Hyderabad"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by location"
        />
        <button
          type="button"
          className="btn btn-outline btn-sm filter-reset"
          onClick={() => {
            setSearch("");
            setSkill("");
            setLocation("");
          }}
          disabled={!hasFilters}
        >
          Reset filters
        </button>
      </section>

      {!error && !loading && data.total > 0 && (
        <p className="talent-count">
          {data.total.toLocaleString("en-IN")} {hasFilters ? "matching" : ""} candidate
          {data.total === 1 ? "" : "s"}
        </p>
      )}

      {error ? (
        <div className="talent-message talent-error" role="alert">
          {error}
        </div>
      ) : loading ? (
        <div className="talent-message">Loading candidates…</div>
      ) : data.candidates.length === 0 ? (
        <div className="talent-message">
          {hasFilters
            ? "No candidates match these filters."
            : "No job seekers have made their profile visible yet. They appear here as soon as they turn on \u201cLet companies find my profile\u201d on VentrixCareerOS."}
        </div>
      ) : (
        <section className="candidate-grid">
          {data.candidates.map((c, index) => (
            <article
              key={c.id}
              className="candidate-card reveal-up"
              style={{ animationDelay: `${Math.min(index * 0.03, 0.3)}s` }}
            >
              {c.hasResume && <span className="status-badge talent-badge">Resume</span>}
              <div className="candidate-top">
                <Avatar id={c.id} name={c.name} hasPhoto={c.hasPhoto} request={request} />
                <div>
                  <h3 className="candidate-name">{c.name || "Candidate"}</h3>
                  <p className="candidate-role">
                    {c.headline || c.preferredRole || "Job seeker"}
                  </p>
                </div>
              </div>

              <div className="candidate-meta">
                <div className="meta-row">
                  <span>Location</span>
                  <strong>{c.location || c.preferredLocation || "Not given"}</strong>
                </div>
                <div className="meta-row">
                  <span>Looking for</span>
                  <strong>
                    {[c.preferredRole, JOB_TYPES[c.jobType] || c.jobType].filter(Boolean).join(", ") ||
                      "Not given"}
                  </strong>
                </div>
                <div className="meta-row">
                  <span>Profile</span>
                  <strong>{c.completion ? `${c.completion}% complete` : "Basic"}</strong>
                </div>
              </div>

              {c.skills?.length > 0 && (
                <div className="skills">
                  {c.skills.slice(0, 6).map((sk) => (
                    <span key={sk} className="skill-tag">
                      {sk}
                    </span>
                  ))}
                  {c.skills.length > 6 && (
                    <span className="skill-tag talent-more">+{c.skills.length - 6}</span>
                  )}
                </div>
              )}

              <div className="card-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm view-button"
                  onClick={() => setSelectedId(c.id)}
                >
                  View profile
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {!loading && !error && pages > 1 && (
        <nav className="talent-pager" aria-label="Pages">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </nav>
      )}

      {selectedId && (
        <TalentProfile id={selectedId} request={request} onClose={() => setSelectedId(null)} />
      )}
      </div>
    </main>
  );
}

function TalentProfile({ id, request, onClose }) {
  const [candidate, setCandidate] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    let active = true;
    request(`/${id}`)
      .then((d) => active && setCandidate(d.candidate))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [id, request]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  async function downloadResume() {
    setDownloading(true);
    try {
      const r = await request(`/${id}/resume`, true);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = candidate?.resume?.fileName || "resume";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setError(e.message);
    } finally {
      setDownloading(false);
    }
  }

  const links = candidate
    ? [
        ["LinkedIn", safeUrl(candidate.linkedinUrl)],
        ["GitHub", safeUrl(candidate.githubUrl)],
        ["Portfolio", safeUrl(candidate.portfolioUrl)],
      ].filter(([, url]) => url)
    : [];

  return (
    <div className="talent-modal" role="dialog" aria-modal="true" aria-labelledby="talentModalTitle">
      <div className="talent-modal-backdrop" onClick={onClose} />
      <div className="talent-modal-card">
        <button
          ref={closeRef}
          type="button"
          className="talent-modal-close"
          onClick={onClose}
          aria-label="Close profile"
        >
          ×
        </button>

        {!candidate && !error && <p className="talent-message">Loading profile…</p>}
        {error && !candidate && (
          <p className="talent-message talent-error" role="alert">
            {error}
          </p>
        )}

        {candidate && (
          <>
            <header className="talent-profile-head">
              <Avatar
                id={id}
                name={candidate.name}
                hasPhoto={candidate.hasPhoto}
                request={request}
                className="candidate-avatar talent-photo"
              />
              <div>
                <h2 id="talentModalTitle">{candidate.name}</h2>
                <p>{candidate.headline || candidate.preferredRole || "Job seeker"}</p>
                <p className="talent-sub">
                  {[candidate.location, candidate.updatedAt && `Updated ${fmtDate(candidate.updatedAt)}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </header>

            <div className="talent-actions">
              {candidate.resume ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={downloadResume}
                  disabled={downloading}
                >
                  {downloading
                    ? "Downloading…"
                    : `Download resume (${fmtSize(candidate.resume.size)})`}
                </button>
              ) : (
                <span className="talent-sub">No resume uploaded</span>
              )}
              {candidate.email && (
                <a className="btn btn-outline btn-sm" href={`mailto:${candidate.email}`}>
                  Email
                </a>
              )}
              {candidate.phone && (
                <a className="btn btn-outline btn-sm" href={telHref(candidate.phone)}>
                  Call
                </a>
              )}
            </div>
            {error && (
              <p className="talent-error" role="alert">
                {error}
              </p>
            )}

            <dl className="talent-facts">
              <div>
                <dt>Email</dt>
                <dd>{candidate.email || "—"}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{candidate.phone || "—"}</dd>
              </div>
              <div>
                <dt>Preferred role</dt>
                <dd>{candidate.preferredRole || "—"}</dd>
              </div>
              <div>
                <dt>Preferred location</dt>
                <dd>{candidate.preferredLocation || "—"}</dd>
              </div>
              <div>
                <dt>Job type</dt>
                <dd>{JOB_TYPES[candidate.jobType] || candidate.jobType || "—"}</dd>
              </div>
              <div>
                <dt>Resume</dt>
                <dd>
                  {candidate.resume
                    ? `${candidate.resume.fileName} · ${fmtDate(candidate.resume.uploadedAt)}`
                    : "—"}
                </dd>
              </div>
            </dl>

            {candidate.skills?.length > 0 && (
              <section className="talent-section">
                <h3>Skills</h3>
                <div className="skills">
                  {candidate.skills.map((sk) => (
                    <span key={sk} className="skill-tag">
                      {sk}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {candidate.bio && (
              <section className="talent-section">
                <h3>About</h3>
                <p>{candidate.bio}</p>
              </section>
            )}
            {candidate.experience && (
              <section className="talent-section">
                <h3>Experience</h3>
                <p>{candidate.experience}</p>
              </section>
            )}
            {candidate.education && (
              <section className="talent-section">
                <h3>Education</h3>
                <p>{candidate.education}</p>
              </section>
            )}
            {links.length > 0 && (
              <section className="talent-section">
                <h3>Links</h3>
                <div className="talent-links">
                  {links.map(([label, url]) => (
                    <a key={label} href={url} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default TalentContent;
