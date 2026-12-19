import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const INITIAL_NOTIFICATIONS = [
  {
    id: "new-application",
    icon: "👤",
    title: "New application received",
    message: "Rahul Sharma applied for Frontend Developer.",
    time: "10 minutes ago",
    unread: true,
  },
  {
    id: "interview-scheduled",
    icon: "🎤",
    title: "Interview scheduled",
    message: "Interview with Priya Nair is scheduled.",
    time: "1 hour ago",
    unread: false,
  },
  {
    id: "candidate-shortlisted",
    icon: "⭐",
    title: "Candidate shortlisted",
    message: "Arjun Mehta was shortlisted.",
    time: "2 hours ago",
    unread: false,
  },
];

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
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [popoverPosition, setPopoverPosition] = useState(null);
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

  const markAllAsRead = () => {
    setNotifications((currentNotifications) =>
      currentNotifications.map((notification) => ({
        ...notification,
        unread: false,
      })),
    );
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
        <span aria-hidden="true">🔔</span>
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
                  <article
                    className={`notifications-item${notification.unread ? " notifications-item--unread" : ""}`}
                    key={notification.id}
                    role="listitem"
                  >
                    <span className="notifications-icon" aria-hidden="true">
                      {notification.icon}
                    </span>
                    <div className="notifications-copy">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>{notification.time}</small>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="notifications-empty">No new notifications</p>
            )}
          </section>,
          document.body,
        )}
    </div>
  );
}

export default NotificationsDropdown;
