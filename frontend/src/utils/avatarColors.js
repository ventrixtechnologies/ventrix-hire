// Gives every initials avatar its own colour, picked from the person's
// initials so the same person always gets the same colour on every page.
const PALETTE = [
  ["#2563eb", "#1d4ed8"], // blue
  ["#7c3aed", "#6d28d9"], // violet
  ["#0d9488", "#0f766e"], // teal
  ["#ea580c", "#c2410c"], // orange
  ["#db2777", "#be185d"], // pink
  ["#059669", "#047857"], // green
  ["#4f46e5", "#4338ca"], // indigo
  ["#0891b2", "#0e7490"], // cyan
];

const SELECTOR = [
  ".candidate-avatar",
  ".interview-avatar",
  ".large-avatar",
  ".candidate-conversation-avatar",
  ".candidate-thread-avatar",
  ".member-avatar",
].join(",");

export function avatarColor(text) {
  const key = String(text || "").trim().toUpperCase();
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

// Big profile avatars (the candidate page) use a soft tint of the person's
// colour with coloured initials, so the header stays calm. Small list
// avatars keep the solid colour.
const SOFT = ".large-avatar";

function paint(el) {
  const text = (el.textContent || "").trim();
  if (!text || text === "…" || el.dataset.avatarKey === text) return;
  if (el.querySelector("img")) return;
  const [from, to] = avatarColor(text);
  el.dataset.avatarKey = text;
  if (el.matches(SOFT)) {
    el.style.background = `linear-gradient(135deg, ${from}14, ${to}24)`;
    el.style.color = to;
    el.style.border = `1px solid ${from}2e`;
    el.style.boxShadow = "none";
    return;
  }
  el.style.background = `linear-gradient(135deg, ${from}, ${to})`;
  el.style.color = "#ffffff";
  el.style.boxShadow = `0 8px 20px ${from}40`;
}

function paintAll(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches?.(SELECTOR)) paint(root);
  root.querySelectorAll?.(SELECTOR).forEach(paint);
}

export function startAvatarColors() {
  if (typeof window === "undefined" || window.__avatarColors) return;
  window.__avatarColors = true;
  const run = () => {
    paintAll(document.body);
    new MutationObserver((records) => {
      records.forEach((r) => {
        if (r.type === "characterData") {
          const el = r.target.parentElement?.closest?.(SELECTOR);
          if (el) paint(el);
        } else {
          r.addedNodes.forEach(paintAll);
          const el = r.target.closest?.(SELECTOR);
          if (el) paint(el);
        }
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) run();
  else window.addEventListener("DOMContentLoaded", run, { once: true });
}
