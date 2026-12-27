// When a dashboard table is wider than its box (on phones, tablets and the
// narrow side panels), it turns into one card per row (see polish.css), so
// nothing has to scroll sideways. Each cell gets its column name as
// data-label so the card can show "Status: Active" instead of a bare value.

function labelTable(table) {
  const headers = [...table.querySelectorAll("thead tr:first-child th, thead tr:first-child td")];
  if (!headers.length) return;

  // A header cell can span several columns.
  const names = [];
  headers.forEach((th) => {
    const span = Number(th.colSpan) || 1;
    for (let i = 0; i < span; i += 1) names.push(th.textContent.trim());
  });

  table.querySelectorAll("tbody tr").forEach((row) => {
    let column = 0;
    [...row.children].forEach((cell) => {
      const span = Number(cell.colSpan) || 1;
      const label = span > 1 ? "" : names[column] || "";
      if (cell.getAttribute("data-label") !== label) cell.setAttribute("data-label", label);
      column += span;
    });
  });

  // Measure the table at its normal width. Reading and writing in the same
  // frame means the change never flashes on screen.
  const box = table.parentElement;
  if (!box) return;
  table.dataset.stack = "measure";
  const tooWide = table.scrollWidth > box.clientWidth + 1;
  table.dataset.stack = tooWide ? "1" : "0";
}

let queued = false;

function labelAll() {
  queued = false;
  document.querySelectorAll(".main-content table, .dashboard-layout table").forEach(labelTable);
}

export function startTableStacking() {
  if (typeof window === "undefined" || !("MutationObserver" in window)) return;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(labelAll);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener("resize", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(labelAll);
  });
  labelAll();
}
