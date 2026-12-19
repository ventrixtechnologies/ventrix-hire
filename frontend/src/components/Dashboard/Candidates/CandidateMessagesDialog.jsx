import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./candidate-messages-dialog.css";

const getApiBaseUrl = () => {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
  }

  return baseUrl.trim().replace(/\/+$/, "");
};

function initials(name) {
  return String(name || "Candidate")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatConversationTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const isToday = date.toDateString() === new Date().toDateString();

  return isToday
    ? date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      })
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
}

function formatMessageTime(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function CandidateMessagesDialog({ candidate, onClose }) {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  const dialogRef = useRef(null);
  const composeRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [conversations, setConversations] = useState([]);
  const [activeCandidateId, setActiveCandidateId] = useState(
    String(candidate?.id || ""),
  );
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("all");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(
    Boolean(candidate?.id),
  );
  const [sending, setSending] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [sendError, setSendError] = useState("");

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  const request = useCallback(
    async (path, options = {}) => {
      const token = localStorage.getItem("ventrixcarrosToken");

      if (!token) {
        navigateRef.current("/login", { replace: true });
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${getApiBaseUrl()}/messages${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigateRef.current("/login", { replace: true });
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The message request could not be completed.");
      }

      return data;
    },
    [],
  );

  const fallbackConversation = candidate
    ? {
        candidate_id: candidate.id,
        candidate,
        job: candidate.job,
        last_message: "",
        last_message_at: null,
        unread_count: 0,
      }
    : null;

  const displayedConversations =
    fallbackConversation &&
    !conversations.some(
      (conversation) =>
        String(conversation.candidate_id) === String(candidate.id),
    )
      ? [fallbackConversation, ...conversations]
      : conversations;

  const activeConversation = displayedConversations.find(
    (conversation) =>
      String(conversation.candidate_id) === String(activeCandidateId),
  );
  const activeCandidate = activeConversation?.candidate || candidate;
  const visibleConversations =
    filter === "unread"
      ? displayedConversations.filter(
          (conversation) => Number(conversation.unread_count) > 0,
        )
      : displayedConversations;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadConversations() {
      setLoadingConversations(true);
      setConversationError("");

      try {
        const data = await request("/conversations", {
          signal: controller.signal,
        });
        const items = Array.isArray(data.conversations)
          ? data.conversations
          : [];

        if (controller.signal.aborted) return;

        setConversations(items);
        setActiveCandidateId((current) => {
          const preferredId = String(candidate?.id || "");

          if (
            preferredId &&
            items.some(
              (conversation) =>
                String(conversation.candidate_id) === preferredId,
            )
          ) {
            return preferredId;
          }

          if (
            current &&
            items.some(
              (conversation) =>
                String(conversation.candidate_id) === current,
            )
          ) {
            return current;
          }

          return String(items[0]?.candidate_id || preferredId);
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setConversationError(
            error.message || "Could not load candidate conversations.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingConversations(false);
        }
      }
    }

    loadConversations();

    return () => controller.abort();
  }, [candidate?.id, request]);

  useEffect(() => {
    if (!activeCandidateId) return undefined;

    const controller = new AbortController();

    async function loadMessages() {
      setMessages([]);
      setLoadingMessages(true);
      setMessageError("");

      try {
        const data = await request(
          `/${encodeURIComponent(activeCandidateId)}`,
          { signal: controller.signal },
        );

        if (!controller.signal.aborted) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessageError(error.message || "Could not load this conversation.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMessages(false);
        }
      }
    }

    loadMessages();

    return () => controller.abort();
  }, [activeCandidateId, request]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  async function sendMessage(event) {
    event.preventDefault();
    const body = draft.trim();

    if (!body || !activeCandidateId || sending) return;

    setSending(true);
    setSendError("");

    try {
      const data = await request(
        `/${encodeURIComponent(activeCandidateId)}`,
        {
          method: "POST",
          body: JSON.stringify({ body }),
        },
      );

      if (!data.item) {
        throw new Error("The server did not confirm that the message was saved.");
      }

      setMessages((current) => [...current, data.item]);
      setConversations((current) =>
        current.map((conversation) =>
          String(conversation.candidate_id) === String(activeCandidateId)
            ? {
                ...conversation,
                last_message: data.item.body,
                last_message_at: data.item.created_at,
                unread_count: 0,
              }
            : conversation,
        ),
      );
      setDraft("");
    } catch (error) {
      setSendError(error.message || "Could not send this message.");
    } finally {
      setSending(false);
    }
  }

  function viewCandidateProfile() {
    if (!activeCandidate?.id) return;

    onClose();
    navigate(`/candidates?id=${encodeURIComponent(activeCandidate.id)}`);
  }

  return (
    <dialog
      ref={dialogRef}
      className="candidate-messages-dialog"
      aria-labelledby="candidateMessagesTitle"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="candidate-messages-shell">
        <header className="candidate-messages-header">
          <div>
            <span className="candidate-messages-eyebrow">CANDIDATE INBOX</span>
            <h2 id="candidateMessagesTitle">Messages</h2>
            <p>
              Keep your conversation with candidates in one place.
            </p>
          </div>

          <div className="candidate-messages-header-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled
              title="Labels are not available yet."
            >
              Manage labels
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => composeRef.current?.focus()}
            >
              New message
            </button>
            <button
              type="button"
              className="candidate-messages-close"
              aria-label="Close messages"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </header>

        <div className="candidate-messages-grid">
          <section
            className="candidate-conversations-panel"
            aria-labelledby="candidateConversationsTitle"
          >
            <div className="candidate-messages-panel-head">
              <h3 id="candidateConversationsTitle">Conversations</h3>
              <span>{displayedConversations.length}</span>
            </div>

            <div className="candidate-conversation-filters">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={filter === "unread" ? "active" : ""}
                aria-pressed={filter === "unread"}
                onClick={() => setFilter("unread")}
              >
                Unread
              </button>
            </div>

            {conversationError && (
              <p className="candidate-messages-error" role="alert">
                {conversationError}
              </p>
            )}

            <div className="candidate-conversations-list">
              {loadingConversations ? (
                <p className="candidate-messages-empty">
                  Loading conversations…
                </p>
              ) : visibleConversations.length ? (
                visibleConversations.map((conversation) => {
                  const person = conversation.candidate || {};
                  const personId = String(conversation.candidate_id);
                  const isActive = personId === String(activeCandidateId);

                  return (
                    <button
                      type="button"
                      key={personId}
                      className={`candidate-conversation-card${isActive ? " active" : ""}`}
                      aria-pressed={isActive}
                      onClick={() => setActiveCandidateId(personId)}
                    >
                      <span className="candidate-conversation-avatar">
                        {initials(person.name)}
                      </span>
                      <span className="candidate-conversation-info">
                        <span className="candidate-conversation-name-row">
                          <strong>{person.name || "Candidate"}</strong>
                          <time>
                            {formatConversationTime(
                              conversation.last_message_at,
                            )}
                          </time>
                        </span>
                        <span className="candidate-conversation-preview">
                          {conversation.last_message ||
                            `Start a conversation with ${person.name || "this candidate"}.`}
                        </span>
                      </span>
                      {Number(conversation.unread_count) > 0 && (
                        <span
                          className="candidate-conversation-unread"
                          aria-label={`${conversation.unread_count} unread messages`}
                        >
                          {conversation.unread_count}
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="candidate-messages-empty">
                  No unread conversations.
                </p>
              )}
            </div>
          </section>

          <section
            className="candidate-thread-panel"
            aria-labelledby="candidateThreadTitle"
          >
            <div className="candidate-messages-panel-head">
              <h3 id="candidateThreadTitle">Thread</h3>
              <div className="candidate-thread-tools">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled
                  title="AI message assistance is not connected yet."
                >
                  Summarize
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled
                  title="Conversation labels are not available yet."
                >
                  Flag
                </button>
              </div>
            </div>

            {activeCandidate ? (
              <>
                <div className="candidate-thread-header">
                  <span className="candidate-thread-avatar">
                    {initials(activeCandidate.name)}
                  </span>
                  <div className="candidate-thread-contact">
                    <strong>{activeCandidate.name || "Candidate"}</strong>
                    <span>
                      {[activeConversation?.job?.title, activeCandidate.email]
                        .filter(Boolean)
                        .join(" · ") || "Candidate conversation"}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={viewCandidateProfile}
                  >
                    View profile
                  </button>
                </div>

                <div
                  className="candidate-messages-list"
                  aria-live="polite"
                  aria-busy={loadingMessages}
                >
                  {messageError && (
                    <p className="candidate-messages-error" role="alert">
                      {messageError}
                    </p>
                  )}
                  {loadingMessages ? (
                    <p className="candidate-messages-empty">
                      Loading messages…
                    </p>
                  ) : messages.length ? (
                    messages.map((message) => (
                      <article
                        key={message.id}
                        className={`candidate-message-bubble ${
                          message.sender_type === "recruiter"
                            ? "outgoing"
                            : "incoming"
                        }`}
                      >
                        <p>{message.body}</p>
                        <time>{formatMessageTime(message.created_at)}</time>
                      </article>
                    ))
                  ) : (
                    <p className="candidate-messages-empty">
                      No messages yet. Send the first message to{" "}
                      {activeCandidate.name || "this candidate"}.
                    </p>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  className="candidate-message-compose"
                  onSubmit={sendMessage}
                >
                  <label htmlFor="candidateMessageDraft">Your reply</label>
                  <textarea
                    ref={composeRef}
                    id="candidateMessageDraft"
                    value={draft}
                    maxLength={5000}
                    placeholder={`Write a message to ${activeCandidate.name || "the candidate"}…`}
                    onChange={(event) => setDraft(event.target.value)}
                  />
                  <div className="candidate-message-compose-footer">
                    <div className="candidate-message-ai-tools">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled
                        title="AI message assistance is not connected yet."
                      >
                        Draft reply
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled
                        title="AI message assistance is not connected yet."
                      >
                        Tone check
                      </button>
                    </div>
                    <div className="candidate-message-send">
                      {sendError && (
                        <span className="candidate-messages-error" role="alert">
                          {sendError}
                        </span>
                      )}
                      <span>{draft.length}/5000</span>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={sending || !draft.trim()}
                      >
                        {sending ? "Sending…" : "Send"}
                      </button>
                    </div>
                  </div>
                </form>
              </>
            ) : (
              <p className="candidate-messages-empty">
                Select a candidate conversation to view its messages.
              </p>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}

export default CandidateMessagesDialog;
