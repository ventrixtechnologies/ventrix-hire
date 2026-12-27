import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./homeHelp.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  window.APP_CONFIG?.API_BASE_URL ||
  ""
).replace(/\/+$/, "");

// Answers for visitors who are not logged in yet. Each topic is matched by
// keywords, so the assistant works without sending anything to an AI service.
const TOPICS = [
  {
    id: "signup",
    question: "How do I create an account?",
    keywords: ["sign up", "signup", "register", "create", "new account", "start", "get started", "join"],
    answer: [
      "Creating an account takes about two minutes:",
      "1. Tap Sign up and enter your company name, work email, full name and a password of at least 8 characters.",
      "2. Accept the terms and tap Create account.",
      "3. We email you a 6-digit code. Enter it to confirm your email.",
      "4. Verify your company with your GSTIN (instant), or upload a document for review.",
      "5. Choose a plan and you land on your dashboard.",
    ],
    actions: ["signup"],
  },
  {
    id: "login",
    question: "How do I log in?",
    keywords: ["log in", "login", "sign in", "signin", "access", "enter"],
    answer: [
      "Tap Log in, then enter your work email and password.",
      "We then email you a 6-digit code. Enter it to finish logging in. The code expires in 5 minutes, and you can tap Resend code for a new one.",
      "You can also use Continue with Google if your account uses a Google email.",
    ],
    actions: ["login"],
  },
  {
    id: "code",
    question: "I didn't get the email code",
    keywords: ["code", "otp", "email not", "not received", "didn't get", "didnt get", "no email", "verification", "resend", "spam"],
    answer: [
      "Codes usually arrive within a minute. If yours hasn't:",
      "• Check your Spam, Junk or Promotions folder.",
      "• Make sure the email address you typed is correct.",
      "• Tap Resend code, then use only the newest code you receive.",
      "Still nothing? Send us a support request and we'll help you get in.",
    ],
    actions: ["support"],
  },
  {
    id: "password",
    question: "I forgot my password",
    keywords: ["forgot", "password", "reset", "change password", "wrong password"],
    answer: [
      "Tap Forgot password on the log in page and enter your work email.",
      "We email you a code that expires in 10 minutes. Enter it, then choose a new password.",
    ],
    actions: ["forgot"],
  },
  {
    id: "google",
    question: "Can I sign up with Google?",
    keywords: ["google", "gmail"],
    answer: [
      "Yes. Tap Continue with Google on the sign up or log in page and choose your account.",
      "For a new account we may ask for your company name and email you a code to confirm it's you.",
    ],
    actions: ["signup", "login"],
  },
  {
    id: "invite",
    question: "My company already has an account",
    keywords: ["already", "exists", "existing", "invite", "team", "colleague", "same company", "add user"],
    answer: [
      "If your company is already on VentrixHire, ask your company admin to invite you. They can do it from Company Profile.",
      "You'll get a 6-digit invite code. Enter it in the Invite code box on the sign up page, so you join your company instead of creating a new one.",
      "If nobody at your company can access the account anymore, send us a support request.",
    ],
    actions: ["signup", "support"],
  },
  {
    id: "gst",
    question: "Why do I need to verify my company?",
    keywords: ["gst", "gstin", "verify", "verification", "document", "pan", "business"],
    answer: [
      "We verify every company so job seekers only see real employers.",
      "Enter your GSTIN and you're verified straight away. No GSTIN? Upload a business document instead and our team reviews it.",
    ],
    actions: ["signup"],
  },
  {
    id: "pricing",
    question: "How much does it cost?",
    keywords: ["price", "pricing", "cost", "plan", "free", "pay", "payment", "subscription", "charge", "trial"],
    answer: [
      "You can see every plan and any current offer in the Pricing section of this page.",
      "You pick a plan after you sign up and verify your company. Payments are handled securely by Razorpay.",
    ],
    actions: ["pricing", "signup"],
  },
  {
    id: "blocked",
    question: "It says too many attempts",
    keywords: ["too many", "attempts", "blocked", "locked", "limit"],
    answer: [
      "For your security we pause log in after several wrong tries.",
      "Wait about 15 minutes, then try again with the newest code we sent you. If it keeps happening, send us a support request.",
    ],
    actions: ["support"],
  },
];

const ACTIONS = {
  signup: { label: "Go to Sign up", path: "/signup" },
  login: { label: "Go to Log in", path: "/login" },
  forgot: { label: "Reset password", path: "/forgot-password" },
  pricing: { label: "See pricing", scroll: "pricing" },
  support: { label: "Contact support", support: true },
};

const SUGGESTED = ["signup", "login", "code", "password", "invite"];

function findTopic(text) {
  const value = ` ${text.toLowerCase()} `;
  let best = null;
  let bestScore = 0;

  for (const topic of TOPICS) {
    const score = topic.keywords.reduce(
      (total, word) => (value.includes(word) ? total + word.length : total),
      0
    );
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }

  return best;
}

const EMPTY_FORM = {
  customer_name: "",
  phone_number: "",
  email: "",
  company_name: "",
  subject: "",
  description: "",
};

function SupportModal({ onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ state: "idle", message: "" });
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();

    if (form.description.trim().length < 10) {
      setStatus({ state: "error", message: "Please describe your question in at least 10 characters." });
      return;
    }

    setStatus({ state: "sending", message: "" });

    try {
      const response = await fetch(`${API_BASE_URL}/support`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          category: "General Enquiry",
          priority: "medium",
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        const detail = data.errors?.[0]?.field
          ? ` Please check the ${data.errors[0].field.replace(/_/g, " ")}.`
          : "";
        throw new Error((data.message || "We couldn't send your request.") + detail);
      }

      const ticket = data.data?.ticket_number || data.ticket_number || data.data?.ticketNumber;
      setStatus({
        state: "done",
        message: ticket
          ? `Thanks! Your ticket number is ${ticket}. We'll reply to ${form.email.trim()} soon.`
          : `Thanks! We've received your request and will reply to ${form.email.trim()} soon.`,
      });
      setForm(EMPTY_FORM);
    } catch (error) {
      setStatus({ state: "error", message: error.message || "We couldn't send your request. Please try again." });
    }
  };

  return (
    <div className="home-help-modal" role="presentation" onClick={onClose}>
      <div
        className="home-help-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="homeSupportTitle"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="home-help-dialog-head">
          <div>
            <h2 id="homeSupportTitle">Customer Support</h2>
            <p>Have a question before you sign up? Send it to us and we'll reply by email.</p>
          </div>
          <button type="button" className="home-help-close" aria-label="Close support form" onClick={onClose}>
            ×
          </button>
        </div>

        {status.state === "done" ? (
          <div className="home-help-success">
            <p>{status.message}</p>
            <button type="button" className="home-help-primary" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form className="home-help-form" onSubmit={submit}>
            <div className="home-help-row">
              <label>
                Your name *
                <input ref={firstField} name="customer_name" value={form.customer_name} onChange={update} required maxLength={150} autoComplete="name" />
              </label>
              <label>
                Phone number *
                <input name="phone_number" value={form.phone_number} onChange={update} required maxLength={20} inputMode="tel" autoComplete="tel" />
              </label>
            </div>
            <div className="home-help-row">
              <label>
                Email *
                <input type="email" name="email" value={form.email} onChange={update} required autoComplete="email" />
              </label>
              <label>
                Company name
                <input name="company_name" value={form.company_name} onChange={update} maxLength={150} autoComplete="organization" />
              </label>
            </div>
            <label>
              Subject *
              <input name="subject" value={form.subject} onChange={update} required maxLength={200} placeholder="e.g. Question about plans" />
            </label>
            <label>
              Your question *
              <textarea name="description" value={form.description} onChange={update} required minLength={10} maxLength={5000} rows={4} placeholder="Tell us how we can help" />
            </label>

            {status.state === "error" && <p className="home-help-error" role="alert">{status.message}</p>}

            <button type="submit" className="home-help-primary" disabled={status.state === "sending"}>
              {status.state === "sending" ? "Sending..." : "Send request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// The home page shows the AI Assistant. The login and create account pages
// show a small Customer Support button instead.
function HomeHelp({ showAssistant = true, showSupport = false }) {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "bot",
      lines: ["Hi! I'm the VentrixHire assistant. I can help you sign up, log in or get back into your account. What do you need?"],
    },
  ]);
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, chatOpen]);

  useEffect(() => {
    if (!chatOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setChatOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chatOpen]);

  const reply = (userText, topic) => {
    const answer = topic
      ? { from: "bot", lines: topic.answer, actions: topic.actions }
      : {
          from: "bot",
          lines: [
            "I'm not sure about that one. I can help with signing up, logging in, email codes, passwords, company verification and pricing.",
            "For anything else, send your question to our support team.",
          ],
          actions: ["support"],
        };
    setMessages((current) => [...current, { from: "user", lines: [userText] }, answer]);
  };

  const ask = (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    reply(text, findTopic(text));
  };

  const runAction = (key) => {
    const action = ACTIONS[key];
    if (action.support) {
      setSupportOpen(true);
    } else if (action.scroll) {
      setChatOpen(false);
      document.getElementById(action.scroll)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(action.path);
    }
  };

  return (
    <>
      <div className="home-help-fabs">
        {showSupport && (
        <button type="button" className="home-help-fab home-help-fab-support" title="Customer Support" onClick={() => setSupportOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
          </svg>
          <span>Customer Support</span>
        </button>
        )}
        {showAssistant && (
        <button
          type="button"
          className="home-help-fab home-help-fab-ai"
          title="AI Assistant"
          aria-expanded={chatOpen}
          aria-controls="homeAiAssistant"
          onClick={() => setChatOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
            <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
          </svg>
          <span>AI Assistant</span>
        </button>
        )}
      </div>

      {showAssistant && chatOpen && (
        <section className="home-help-chat" id="homeAiAssistant" aria-label="AI Assistant">
          <header className="home-help-chat-head">
            <div>
              <strong>AI Assistant</strong>
              <span>Help with sign up and log in</span>
            </div>
            <button type="button" className="home-help-close" aria-label="Close AI assistant" onClick={() => setChatOpen(false)}>
              ×
            </button>
          </header>

          <div className="home-help-messages" ref={listRef}>
            {messages.map((message, index) => (
              <div key={index} className={`home-help-msg home-help-msg-${message.from}`}>
                {message.lines.map((line, lineIndex) => (
                  <p key={lineIndex}>{line}</p>
                ))}
                {message.actions && (
                  <div className="home-help-actions">
                    {message.actions.map((key) => (
                      <button key={key} type="button" onClick={() => runAction(key)}>
                        {ACTIONS[key].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="home-help-suggested">
            {SUGGESTED.map((id) => {
              const topic = TOPICS.find((item) => item.id === id);
              return (
                <button key={id} type="button" onClick={() => reply(topic.question, topic)}>
                  {topic.question}
                </button>
              );
            })}
          </div>

          <form className="home-help-input" onSubmit={ask}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about sign up or log in"
              aria-label="Your question"
              maxLength={300}
            />
            <button type="submit" aria-label="Send">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12l16-8-6 16-2-7-8-1z" />
              </svg>
            </button>
          </form>
          <p className="home-help-note">Please don't share passwords or codes here.</p>
        </section>
      )}

      {supportOpen && <SupportModal onClose={() => setSupportOpen(false)} />}
    </>
  );
}

export default HomeHelp;
