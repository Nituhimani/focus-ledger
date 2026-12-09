import { CATS, PRODUCTIVE, BAD, NO_OVERRIDE } from "./rules.js";

// Your daily targets in minutes (edit freely)
const TARGETS = { "Job Search": 120, "Learning": 150, "Building": 60 };
const MAX_DISTRACT = 45;
const COLORS = { "Job Search": "#2563eb", Learning: "#16a34a", Building: "#0d9488", Social: "#f59e0b", Entertainment: "#dc2626", Other: "#94a3b8" };

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
const keyOf = (d) => d.toLocaleDateString("en-CA");
const tm = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

let DAYS = {}, OVERRIDES = {};

async function load() {
  ({ days: DAYS = {}, overrides: OVERRIDES = {} } = await chrome.storage.local.get(["days", "overrides"]));
  const inp = $("#date");
  if (!inp.value) inp.value = keyOf(new Date());
  render(inp.value);
}

function hourBins(d) {
  const bins = Array.from({ length: 24 }, () => ({}));
  for (const g of d.segs) {
    let t = g.s;
    while (t < g.e) {
      const hEnd = new Date(t).setMinutes(60, 0, 0);
      const e = Math.min(g.e, hEnd), h = new Date(t).getHours();
      bins[h][g.c] = (bins[h][g.c] || 0) + (e - t) / 60000;
      t = e;
    }
  }
  return bins;
}

function stretches(d) {
  const out = [];
  for (const g of d.segs.filter((g) => BAD.has(g.c))) {
    const l = out[out.length - 1];
    if (l && g.s - l.e < 180000) { l.e = g.e; l.items[g.l] = (l.items[g.l] || 0) + (g.e - g.s); }
    else out.push({ s: g.s, e: g.e, items: { [g.l]: g.e - g.s } });
  }
  return out;
}

function render(k) {
  const d = DAYS[k] || { cats: {}, items: {}, segs: [] };
  const total = Object.values(d.cats).reduce((a, b) => a + b, 0);
  const prod = [...PRODUCTIVE].reduce((a, c) => a + (d.cats[c] || 0), 0);
  const dist = [...BAD].reduce((a, c) => a + (d.cats[c] || 0), 0);
  $("#note").textContent = total ? "" : "No data for this day yet.";

  $("#stats").innerHTML = [
    ["Browser time", fmt(total), ""],
    ["Productive", fmt(prod), total ? Math.round((prod / total) * 100) + "% of your time" : ""],
    ["Distraction", fmt(dist), total ? Math.round((dist / total) * 100) + "% of your time" : ""]
  ].map(([a, b, c]) => `<div class="card"><div class="mut">${a}</div><div class="big">${b}</div><div class="mut">${c}</div></div>`).join("");

  const max = Math.max(1, ...CATS.map((c) => d.cats[c] || 0));
  $("#cats").innerHTML = CATS.map((c) => `<div class="bar"><span class="n"><span class="dot" style="background:${COLORS[c]}"></span>${c}</span>
    <span class="b"><i style="width:${((d.cats[c] || 0) / max) * 100}%;background:${COLORS[c]}"></i></span><span class="t">${fmt(d.cats[c] || 0)}</span></div>`).join("");

  const bins = hourBins(d);
  $("#hours").innerHTML = bins.map((b, h) => `<div class="col" title="${h}:00">${CATS.map((c) => b[c] ? `<div style="height:${(b[c] / 60) * 100}%;background:${COLORS[c]}"></div>` : "").join("")}${h % 3 === 0 ? `<span class="lbl">${h}h</span>` : ""}</div>`).join("");

  const st = stretches(d).filter((x) => x.e - x.s >= 300000);
  $("#stretches").innerHTML = st.length ? `<table>${st.map((x) => {
    const top = Object.entries(x.items).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([l]) => esc(l)).join(" · ");
    return `<tr><td>${tm(x.s)} – ${tm(x.e)}</td><td><b>${fmt((x.e - x.s) / 1000)}</b></td><td class="mut">${top}</td></tr>`;
  }).join("")}</table>` : `<span class="mut">No distraction stretch over 5 minutes. 👏</span>`;

  $("#advice").innerHTML = advice(d, bins, st, dist).map((a) => `<li>${a}</li>`).join("");

  const items = Object.entries(d.items).sort((a, b) => b[1].s - a[1].s).slice(0, 15);
  $("#items").innerHTML = items.map(([l, v]) => `<tr><td><span class="dot" style="background:${COLORS[v.c]}"></span>${esc(l)}</td><td>${fmt(v.s)}</td><td>${
    v.h && !NO_OVERRIDE.has(v.h) ? `<select data-host="${esc(v.h)}">${CATS.map((c) => `<option ${((OVERRIDES[v.h] || v.c) === c) ? "selected" : ""}>${c}</option>`).join("")}</select>` : `<span class="mut">${v.c}</span>`}</td></tr>`).join("");

  const keys = Object.keys(DAYS).sort().slice(-7).reverse();
  $("#week").innerHTML = `<tr><th>Day</th><th>Productive</th><th>Distraction</th><th>Total</th></tr>` + keys.map((x) => {
    const c = DAYS[x].cats, p = [...PRODUCTIVE].reduce((a, n) => a + (c[n] || 0), 0), b = [...BAD].reduce((a, n) => a + (c[n] || 0), 0);
    return `<tr><td>${x}</td><td>${fmt(p)}</td><td>${fmt(b)}</td><td>${fmt(Object.values(c).reduce((a, n) => a + n, 0))}</td></tr>`;
  }).join("");
}

function advice(d, bins, st, dist) {
  const out = [];
  const mins = (c) => (d.cats[c] || 0) / 60;
  if (!Object.keys(d.cats).length) return ["Nothing tracked yet — keep the browser open and check back tonight."];
  for (const [c, t] of Object.entries(TARGETS)) {
    const m = mins(c);
    out.push(m >= t ? `✅ <b>${c}</b>: ${fmt(m * 60)} (target ${t}m)` : `⬜ <b>${c}</b>: ${fmt(m * 60)} — ${Math.round(t - m)} min short of your ${t}m target`);
  }
  const dm = dist / 60;
  out.push(dm <= MAX_DISTRACT ? `✅ <b>Distraction</b>: ${fmt(dist)} (limit ${MAX_DISTRACT}m)` : `⚠️ <b>Distraction</b>: ${fmt(dist)} — ${Math.round(dm - MAX_DISTRACT)} min over your ${MAX_DISTRACT}m limit. That's time you could have spent on ${Math.round(dm / 30)} LeetCode problems.`);
  const worst = Object.entries(d.items).filter(([, v]) => BAD.has(v.c)).sort((a, b) => b[1].s - a[1].s)[0];
  if (worst) out.push(`Biggest time sink: <b>${esc(worst[0])}</b> (${fmt(worst[1].s)}).`);
  if (st.length) { const lg = st.sort((a, b) => (b.e - b.s) - (a.e - a.s))[0]; out.push(`Longest slip: <b>${fmt((lg.e - lg.s) / 1000)}</b> starting at ${tm(lg.s)}. Decide now what you'll do instead at that time tomorrow.`); }
  const peak = bins.map((b, h) => [h, (b.Social || 0) + (b.Entertainment || 0)]).sort((a, b) => b[1] - a[1])[0];
  if (peak && peak[1] > 10) out.push(`You drift most around <b>${peak[0]}:00–${peak[0] + 1}:00</b>. Put your hardest task (DSA / resume) right before it, and a fixed break during it.`);
  if (mins("Social") > 20 && d.items["LinkedIn (feed scrolling)"]) out.push(`LinkedIn feed took ${fmt(d.items["LinkedIn (feed scrolling)"].s)}. Use LinkedIn only via the Jobs/Profile/Messaging tabs, and post/comment in one fixed 20-min slot.`);
  return out;
}

$("#date").addEventListener("change", (e) => render(e.target.value));
$("#items").addEventListener("change", async (e) => {
  if (!e.target.dataset.host) return;
  OVERRIDES[e.target.dataset.host] = e.target.value;
  await chrome.storage.local.set({ overrides: OVERRIDES });
  $("#note").textContent = `Saved: ${e.target.dataset.host} → ${e.target.value} (applies from now on)`;
});
chrome.storage.onChanged.addListener((c) => { if (c.days) { DAYS = c.days.newValue || {}; if ($("#date").value === keyOf(new Date())) render($("#date").value); } });
load();
