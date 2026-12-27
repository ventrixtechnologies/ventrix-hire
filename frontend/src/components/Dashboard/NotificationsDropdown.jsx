import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, Mic, PartyPopper, Star, Undo2, UserRound } from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  window.APP_CONFIG?.API_BASE_URL ||
  ""
).replace(/\/+$/, "");

const SEEN_KEY = "ventrixcarrosNotificationsSeenAt";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const TOAST_KEY = "ventrixcarrosNotificationsToastAt";
const REFRESH_MS = 30 * 1000;
const TOAST_MS = 8000;

// Items that deserve a pop-up as soon as they arrive.
function isToastWorthy(item) {
  return item.id.startsWith("application-");
}

// New items since the last pop-up. The first visit only sets the starting point.
function takeNewToastItems(items) {
  const stored = Number(localStorage.getItem(TOAST_KEY));
  const newest = items.reduce((max, item) => Math.max(max, item.date.getTime()), 0);
  if (!stored) {
    localStorage.setItem(TOAST_KEY, String(Math.max(Date.now(), newest)));
    return [];
  }
  const fresh = items.filter((item) => isToastWorthy(item) && item.date.getTime() > stored);
  if (newest > stored) localStorage.setItem(TOAST_KEY, String(newest));
  return fresh;
}

const toastStyles = {
  wrap: {
    position: "fixed",
    right: 16,
    bottom: 16,
    zIndex: 10000,
    width: "min(360px, calc(100vw - 32px))",
    background: "#ffffff",
    color: "#172033",
    border: "1px solid #dbe3f0",
    borderLeft: "4px solid #2563eb",
    borderRadius: 10,
    boxShadow: "0 12px 32px rgba(15, 23, 42, 0.18)",
    padding: "14px 16px",
    display: "flex",
    gap: 12,
    alignItems: "flex-start",
    fontFamily: "inherit",
  },
  copy: { flex: 1, minWidth: 0, display: "grid", gap: 4 },
  link: { color: "#2563eb", fontWeight: 600, textDecoration: "none" },
  close: {
    border: 0,
    background: "transparent",
    fontSize: 18,
    lineHeight: 1,
    cursor: "pointer",
    color: "#64748b",
    padding: 2,
  },
};

function timeAgo(date) {
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function toDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function fetchList(path, key) {
  const token = localStorage.getItem("ventrixcarrosToken");
  if (!token || !API_BASE_URL) return [];
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json().catch(() => ({}));
    return Array.isArray(data[key]) ? data[key] : [];
  } catch {
    return [];
  }
}

// Real activity from the company's applications and interviews.
async function loadNotifications() {
  const [applications, interviews] = await Promise.all([
    fetchList("/applications", "applications"),
    fetchList("/interviews", "interviews"),
  ]);
  const oldest = Date.now() - MAX_AGE_MS;
  const items = [];

  applications.forEach((application) => {
    const name = application.candidate?.name || "A candidate";
    const job = application.job?.title || "a job";
    const created = toDate(application.createdAt || application.created_at);
    const updated = toDate(application.updatedAt || application.updated_at) || created;

    if (created && created.getTime() >= oldest) {
      items.push({
        id: `application-${application.id}`,
        icon: <UserRound size={16} strokeWidth={2} aria-hidden="true" />,
        title: "New application received",
        message: `${name} applied for ${job}.`,
        date: created,
        link: `/candidates?applicationId=${application.id}`,
      });
    }

    const statusChange = {
      shortlisted: { icon: <Star size={16} strokeWidth={2} aria-hidden="true" />, title: "Candidate shortlisted", text: `${name} was shortlisted for ${job}.` },
      withdrawn: { icon: <Undo2 size={16} strokeWidth={2} aria-hidden="true" />, title: "Application withdrawn", text: `${name} withdrew from ${job}.` },
      hired: { icon: <PartyPopper size={16} strokeWidth={2} aria-hidden="true" />, title: "Candidate hired", text: `${name} was hired for ${job}.` },
    }[application.status];

    if (
      statusChange &&
      updated &&
      updated.getTime() >= oldest &&
      (!created || updated.getTime() - created.getTime() > 1000)
    ) {
      items.push({
        id: `status-${application.id}-${application.status}`,
        icon: statusChange.icon,
        title: statusChange.title,
        message: statusChange.text,
        date: updated,
        link: `/candidates?applicationId=${application.id}`,
      });
    }
  });

  interviews.forEach((interview) => {
    if (interview.status !== "scheduled") return;
    const created = toDate(interview.created_at || interview.createdAt);
    if (!created || created.getTime() < oldest) return;
    const name = interview.candidate?.name || "a candidate";
    const when = [interview.interview_date, String(interview.interview_time || "").slice(0, 5)]
      .filter(Boolean)
      .join(" at ");
    items.push({
      id: `interview-${interview.id}`,
      icon: <Mic size={16} strokeWidth={2} aria-hidden="true" />,
      title: "Interview scheduled",
      message: `Interview with ${name}${when ? ` on ${when}` : ""}.`,
      date: created,
      link: "/interviews",
    });
  });

  return items.sort((first, second) => second.date - first.date).slice(0, 15);
}

function getPopoverPosition(trigger) {
  const bounds = trigger.getBoundingClientRect();
  const popoverWidth = Math.min(360, window.innerWidth - 32);
  const maxRight = window.innerWidth - popoverWidth - 12;

  return {
    top: bounds.bottom + 12,
    right: Math.max(
      12,
      Math.min(window.innerWidth - bounds.right, maxRight),
    ),
  };
}

function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [seenAt, setSeenAt] = useState(
    () => Number(localStorage.getItem(SEEN_KEY)) || 0,
  );
  const notifications = items.map((item) => ({
    ...item,
    time: timeAgo(item.date),
    unread: item.date.getTime() > seenAt,
  }));
  const [popoverPosition, setPopoverPosition] = useState(null);
  const [toast, setToast] = useState(null);
  const menuRef = useRef(null);
  const popoverRef = useRef(null);
  const triggerRef = useRef(null);
  const unreadCount = notifications.filter(
    (notification) => notification.unread,
  ).length;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const closeOnOutsideClick = (event) => {
      if (
        !menuRef.current?.contains(event.target) &&
        !popoverRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const repositionPopover = () => {
      if (triggerRef.current) {
        setPopoverPosition(getPopoverPosition(triggerRef.current));
      }
    };

    window.addEventListener("resize", repositionPopover);

    return () => {
      window.removeEventListener("resize", repositionPopover);
    };
  }, [isOpen]);

  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      loadNotifications().then((loaded) => {
        if (cancelled) return;
        setItems(loaded);
        const fresh = takeNewToastItems(loaded);
        if (fresh.length === 1) {
          setToast({ ...fresh[0], key: fresh[0].id });
        } else if (fresh.length > 1) {
          setToast({
            key: fresh.map((item) => item.id).join(","),
            icon: <UserRound size={16} strokeWidth={2} aria-hidden="true" />,
            title: `${fresh.length} new applications`,
            message: fresh
              .slice(0, 3)
              .map((item) => item.message)
              .join(" "),
            link: "/applications",
            linkText: "View applications",
          });
        }
      });
    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const markAllAsRead = () => {
    const now = Date.now();
    localStorage.setItem(SEEN_KEY, String(now));
    setSeenAt(now);
  };

  return (
    <div className="notifications-menu" ref={menuRef}>
      <button
        className="icon-btn notifications-trigger"
        id="notificationButton"
        type="button"
        title="Notifications"
        aria-label={
          unreadCount
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="notificationPanel"
        onClick={(event) => {
          if (isOpen) {
            setIsOpen(false);
            return;
          }

          setPopoverPosition(getPopoverPosition(event.currentTarget));
          setIsOpen(true);
        }}
        ref={triggerRef}
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notifications-badge" aria-hidden="true">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen &&
        createPortal(
          <section
            className="notifications-popover"
            id="notificationPanel"
            role="dialog"
            aria-label="Notifications"
            ref={popoverRef}
            style={popoverPosition || undefined}
          >
            <div className="notifications-header">
              <h2>Notifications</h2>
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
              >
                Mark all as read
              </button>
            </div>

            {notifications.length > 0 ? (
              <div className="notifications-list" role="list">
                {notifications.map((notification) => (
                  <a
                    className={`notifications-item${notification.unread ? " notifications-item--unread" : ""}`}
                    key={notification.id}
                    role="listitem"
                    href={notification.link}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    <span className="notifications-icon" aria-hidden="true">
                      {notification.icon}
                    </span>
                    <div className="notifications-copy">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>{notification.time}</small>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="notifications-empty">No recent activity yet</p>
            )}
          </section>,
          document.body,
        )}

      {toast &&
        createPortal(
          <div
            className="notifications-toast"
            role="status"
            aria-live="polite"
            style={toastStyles.wrap}
          >
            <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none", width: 32, height: 32, borderRadius: 8, background: "#eef3ff", color: "#2563eb" }}>
              {toast.icon}
            </span>
            <div style={toastStyles.copy}>
              <strong>{toast.title}</strong>
              <span>{toast.message}</span>
              <a href={toast.link} style={toastStyles.link}>
                {toast.linkText || "View application"}
              </a>
            </div>
            <button
              type="button"
              aria-label="Close notification"
              style={toastStyles.close}
              onClick={() => setToast(null)}
            >
              ×
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default NotificationsDropdown;
