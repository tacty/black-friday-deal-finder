// DealSleuth's browser code: one small module that renders the board from
// data.js, with no network calls at all — search, filters, sorting,
// cross-store price comparison and saved deals all run on the data
// already in the page. Routes are hashes so every view is a link:
//   #/            the full board
//   #/best        only NEW LOW + STRONG deals, biggest discount first
//   #/saved       the shopper's starred deals (localStorage)
//   #/deal/<id>  one deal, with every store that sells it
//   #/about       how each price was checked

import { deals, STORES, CATEGORIES, CHECKED_LABEL, SIGNAL_LABELS } from "./data.js";

const app = document.getElementById("app");
const SAVE_KEY = "dealsleuth-saved-v1";

const pct = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => Math.round((d.was - d.price) * 100) / 100;
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyShort = (n) => (Number.isInteger(n) ? "$" + n.toLocaleString("en-US") : money(n));

function loadSaved() {
  try { return new Set(JSON.parse(localStorage.getItem(SAVE_KEY) ?? "[]")); }
  catch { return new Set(); }
}
function storeSaved(set) {
  localStorage.setItem(SAVE_KEY, JSON.stringify([...set]));
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function othersOf(deal) {
  return deals.filter((d) => d.group === deal.group && d.id !== deal.id)
    .sort((a, b) => a.price - b.price);
}

function cardHtml(deal, savedSet) {
  const off = pct(deal);
  const others = othersOf(deal);
  const cheapest = others.length > 0 && deal.price <= Math.min(...others.map((o) => o.price));
  const also = others.length
    ? `<p class="also">Also at ${others.map((o) => `${esc(o.store)} <b>${moneyShort(o.price)}</b>`).join(" · ")}
       — this is ${cheapest ? "the cheapest" : "not the cheapest"} of ${others.length + 1} stores.</p>`
    : "";
  const per = deal.monthly ? "<small>/mo</small>" : "";
  return `<article class="card">
    <div class="card-top"><span class="store">${esc(deal.store)}</span><span class="cat">${esc(deal.category)}</span></div>
    <h3><a href="#/deal/${deal.id}">${esc(deal.title)}</a></h3>
    <div class="price-row">
      <span class="now">${moneyShort(deal.price)}${per}</span>
      <span class="was">${moneyShort(deal.was)}${deal.monthly ? "/mo" : ""}</span>
      <span class="off">−${off}%</span>
    </div>
    <p class="save-line">You save ${money(saved(deal))}${deal.monthly ? " a month" : ""}</p>
    <span class="signal ${deal.signal}">${SIGNAL_LABELS[deal.signal]}</span>
    <p class="signal-note">${esc(deal.signalNote)}</p>
    ${also}
    <p class="meta">Checked ${esc(CHECKED_LABEL)} · Source: ${esc(deal.source)}</p>
    <div class="card-actions">
      <a class="btn btn-primary" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a>
      <button class="btn btn-ghost save-btn" data-id="${deal.id}" aria-pressed="${savedSet.has(deal.id)}">${savedSet.has(deal.id) ? "★ Saved" : "☆ Save"}</button>
    </div>
  </article>`;
}

function boardStats(list) {
  const count = list.length;
  const avg = count ? Math.round(list.reduce((s, d) => s + pct(d), 0) / count) : 0;
  const best = count ? Math.max(...list.map(pct)) : 0;
  const total = list.reduce((s, d) => s + saved(d), 0);
  return `<section class="stats" aria-label="Board totals">
    <div class="stat"><b>${count}</b><span>live deals on this board</span></div>
    <div class="stat"><b>${avg}%</b><span>average discount</span></div>
    <div class="stat"><b>−${best}%</b><span>deepest cut</span></div>
    <div class="stat"><b>${money(total)}</b><span>total savings if you bought one of each</span></div>
  </section>`;
}

function renderBoard(state) {
  const savedSet = loadSaved();
  let list = [...deals];
  if (state.view === "best") list = list.filter((d) => d.signal !== "routine");
  if (state.view === "saved") list = list.filter((d) => savedSet.has(d.id));
  if (state.q) {
    const q = state.q.toLowerCase();
    list = list.filter((d) => (d.title + " " + d.store + " " + d.category).toLowerCase().includes(q));
  }
  if (state.cat !== "all") list = list.filter((d) => d.category === state.cat);
  if (state.store !== "all") list = list.filter((d) => d.store === state.store);
  if (state.minOff > 0) list = list.filter((d) => pct(d) >= state.minOff);
  const sorts = {
    off: (a, b) => pct(b) - pct(a) || saved(b) - saved(a),
    saved: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.price - b.price,
    name: (a, b) => a.title.localeCompare(b.title),
  };
  list.sort(sorts[state.sort] ?? sorts.off);

  const heading = state.view === "best"
    ? "Best of the best"
    : state.view === "saved" ? "Your saved deals" : "All Black Friday deals";
  const lede = state.view === "best"
    ? "Only the deals our check calls a new low or a strong deal, biggest discount first. Routine sales are left out."
    : state.view === "saved"
      ? "Deals you starred — kept in this browser only, nothing leaves your device."
      : "Every deal below was checked against a named source on 28 Nov 2026. Search, filter by category or store, or sort by the biggest cut.";

  const chips = CATEGORIES.map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${esc(c)}</button>`).join("");
  const storeOpts = ["all", ...STORES].map((s) => `<option value="${esc(s)}" ${state.store === s ? "selected" : ""}>${s === "all" ? "All stores" : esc(s)}</option>`).join("");
  const offOpts = [0, 25, 40, 50, 60].map((v) => `<option value="${v}" ${state.minOff === v ? "selected" : ""}>${v === 0 ? "Any discount" : "At least " + v + "% off"}</option>`).join("");
  const sortOpts = [["off", "Biggest % off"], ["saved", "Most dollars saved"], ["price", "Lowest price first"], ["name", "Name A–Z"]]
    .map(([v, l]) => `<option value="${v}" ${state.sort === v ? "selected" : ""}>${l}</option>`).join("");

  app.innerHTML = `
    <h2>${heading}</h2>
    <p class="lede">${lede}</p>
    ${boardStats(list)}
    <section class="controls">
      <div class="searchrow">
        <input type="search" id="q" placeholder="Search deals, stores, categories…" value="${esc(state.q)}" aria-label="Search deals">
        <select id="store" aria-label="Filter by store">${storeOpts}</select>
        <select id="minoff" aria-label="Minimum discount">${offOpts}</select>
        <select id="sort" aria-label="Sort deals">${sortOpts}</select>
      </div>
      <div class="chips">
        <button class="chip" data-cat="all" aria-pressed="${state.cat === "all"}">All categories</button>
        ${chips}
      </div>
      <p class="resultline">Showing <b>${list.length}</b> of ${deals.length} deals · ${esc(CHECKED_LABEL)}</p>
    </section>
    ${list.length ? `<section class="grid">${list.map((d) => cardHtml(d, savedSet)).join("")}</section>`
      : `<div class="empty"><p>No deals match that. Try clearing a filter — or check the Best of the best board.</p></div>`}`;

  document.getElementById("q").addEventListener("input", (e) => { state.q = e.target.value; renderBoard(state); keepFocus("q"); });
  document.getElementById("store").addEventListener("change", (e) => { state.store = e.target.value; renderBoard(state); });
  document.getElementById("minoff").addEventListener("change", (e) => { state.minOff = Number(e.target.value); renderBoard(state); });
  document.getElementById("sort").addEventListener("change", (e) => { state.sort = e.target.value; renderBoard(state); });
  app.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    state.cat = b.dataset.cat; renderBoard(state);
  }));
  bindSaveButtons(state);
}

function keepFocus(id) {
  const el = document.getElementById(id);
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
}

function bindSaveButtons(state) {
  app.querySelectorAll(".save-btn").forEach((b) => b.addEventListener("click", () => {
    const set = loadSaved();
    if (set.has(b.dataset.id)) set.delete(b.dataset.id); else set.add(b.dataset.id);
    storeSaved(set);
    updateSavedCount();
    render();
  }));
}

function updateSavedCount() {
  const el = document.getElementById("saved-count");
  if (el) el.textContent = String(loadSaved().size);
}

function renderDetail(id) {
  const deal = deals.find((d) => d.id === id);
  if (!deal) { location.hash = "#/"; return; }
  const savedSet = loadSaved();
  const group = deals.filter((d) => d.group === deal.group).sort((a, b) => a.price - b.price);
  const rows = group.map((d) => `<tr>
    <td>${esc(d.store)}</td>
    <td>${moneyShort(d.price)}${d.monthly ? "/mo" : ""}</td>
    <td>${moneyShort(d.was)}${d.monthly ? "/mo" : ""}</td>
    <td>−${pct(d)}%</td>
    <td>${d.id === deal.id ? "← this listing" : (d.id === group[0].id ? '<span class="cheapest">cheapest</span>' : "")}</td>
    <td><a href="${esc(d.url)}" target="_blank" rel="noopener">Open ↗</a></td>
  </tr>`).join("");
  app.innerHTML = `
    <p><a class="back" href="#/">← Back to all deals</a></p>
    <article class="detail">
      <span class="store">${esc(deal.store)}</span> · <span class="cat">${esc(deal.category)}</span>
      <h2>${esc(deal.title)}</h2>
      <div class="price-row">
        <span class="now">${moneyShort(deal.price)}${deal.monthly ? "<small>/mo</small>" : ""}</span>
        <span class="was">${moneyShort(deal.was)}${deal.monthly ? "/mo" : ""}</span>
        <span class="off">−${pct(deal)}%</span>
      </div>
      <p class="save-line">You save ${money(saved(deal))}${deal.monthly ? " a month" : ""}</p>
      <span class="signal ${deal.signal}">${SIGNAL_LABELS[deal.signal]}</span>
      <p class="signal-note">${esc(deal.signalNote)}</p>
      <dl class="kv">
        <dt>Store</dt><dd>${esc(deal.store)}</dd>
        <dt>Checked</dt><dd>${esc(CHECKED_LABEL)}</dd>
        <dt>Price source</dt><dd>${esc(deal.source)}</dd>
        <dt>Store link</dt><dd><a href="${esc(deal.url)}" target="_blank" rel="noopener">${esc(deal.url)}</a></dd>
      </dl>
      ${group.length > 1 ? `<h3>Same product at every store we found</h3>
      <table class="compare-table">
        <thead><tr><th>Store</th><th>Sale</th><th>Usual</th><th>Off</th><th></th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="meta">The cheapest store for this product is <b>${esc(group[0].store)}</b> at ${moneyShort(group[0].price)}.</p>` : ""}
      <div class="card-actions">
        <a class="btn btn-primary" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a>
        <button class="btn btn-ghost save-btn" data-id="${deal.id}" aria-pressed="${savedSet.has(deal.id)}">${savedSet.has(deal.id) ? "★ Saved" : "☆ Save"}</button>
      </div>
    </article>`;
  bindSaveButtons(null);
}

function renderAbout() {
  app.innerHTML = `
    <h2>How we check a deal</h2>
    <div class="method">
      <p class="lede">A discount is only as honest as the “was” price behind it. Here is exactly
      what DealSleuth does before a deal reaches the board.</p>
      <h3>1. Read the price at a named source</h3>
      <p>Every price on this board was read on 28 Nov 2026 from a deal roundup that names
      the store — The Shortcut, TradingView/Benzinga, Fox News deals, TechResearchOnline,
      BeeBulletin, Product Bible, or the Walmart Black Friday ad as transcribed by
      Weekly Ad Hunters. Each card names its source and the time it was checked.</p>
      <h3>2. Check the “was” price too</h3>
      <p>The discount is computed from the two prices the same source quoted. Where a
      source gave no usual price, the deal is not listed at all — no “was” is ever guessed.</p>
      <h3>3. Give an honest verdict</h3>
      <ul>
        <li><span class="signal new-low">NEW LOW</span> — the lowest price the source has seen for this product.</li>
        <li><span class="signal strong">STRONG DEAL</span> — a deep, real cut, but not a record low.</li>
        <li><span class="signal routine">ROUTINE SALE</span> — a small cut, or a discount off an inflated list price. Shown, not hidden.</li>
      </ul>
      <h3>4. Compare the same product across stores</h3>
      <p>Where two or more stores sell the same product, the card says so and the detail
      page lines them up, so you can see at a glance which store is actually cheapest.</p>
      <h3>What this board is not</h3>
      <p>DealSleuth takes no payment from any store, runs no ads, and earns nothing if
      you buy. Prices move fast over Black Friday weekend — always confirm the price on
      the store page before you pay.</p>
    </div>`;
}

const state = { view: "board", q: "", cat: "all", store: "all", minOff: 0, sort: "off" };

function render() {
  const hash = location.hash || "#/";
  document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === hash || (hash === "#/" && a.dataset.nav === "board")));
  if (hash.startsWith("#/deal/")) { renderDetail(hash.slice(7)); return; }
  if (hash === "#/best") { state.view = "best"; renderBoard(state); return; }
  if (hash === "#/saved") { state.view = "saved"; renderBoard(state); return; }
  if (hash === "#/about") { renderAbout(); return; }
  state.view = "board";
  renderBoard(state);
}

window.addEventListener("hashchange", render);
updateSavedCount();
render();
