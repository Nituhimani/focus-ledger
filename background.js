import { classify, BAD } from "./rules.js";

const IDLE_SECONDS = 120;     // no keyboard/mouse for this long = idle (unless audio is playing)
const NUDGE_MIN = 15;         // notify after this many continuous minutes of Social/Entertainment
const MAX_GAP_MS = 90000;     // never credit more than this between two checks (sleep protection)

let st = null; // { cur, badSince, lastNudge }
let q = Promise.resolve();
const run = (fn) => (q = q.then(fn).catch((e) => console.error(e)));
const dayKey = (t) => new Date(t).toLocaleDateString("en-CA");

async function loadState() {
  if (st) return;
  const { state } = await chrome.storage.session.get("state");
  st = state || { cur: null, badSince: 0, lastNudge: 0 };
}

async function record(cur, now) {
  const elapsed = Math.min(now - cur.start, MAX_GAP_MS);
  if (elapsed < 1000) return;
  const secs = elapsed / 1000, end = cur.start + elapsed;
  const { days = {} } = await chrome.storage.local.get("days");
  const k = dayKey(cur.start);
  const d = (days[k] ||= { cats: {}, items: {}, segs: [] });
  d.cats[cur.cat] = (d.cats[cur.cat] || 0) + secs;
  const it = (d.items[cur.label] ||= { c: cur.cat, s: 0, h: cur.host });
  it.s += secs;
  const last = d.segs[d.segs.length - 1];
  if (last && last.l === cur.label && cur.start - last.e < 5000) last.e = end;
  else d.segs.push({ s: cur.start, e: end, c: cur.cat, l: cur.label });
  const keys = Object.keys(days).sort();
  while (keys.length > 60) delete days[keys.shift()];
  await chrome.storage.local.set({ days });
}

async function currentActivity() {
  const state = await chrome.idle.queryState(IDLE_SECONDS);
  if (state === "locked") return null;
  const w = await chrome.windows.getLastFocused().catch(() => null);
  if (!w || !w.focused) return null; // browser not in front (e.g. you're in VS Code)
  const [tab] = await chrome.tabs.query({ active: true, windowId: w.id });
  if (!tab || !tab.url || !/^https?:/.test(tab.url)) return null;
  if (state === "idle" && !tab.audible) return null;
  const { overrides = {} } = await chrome.storage.local.get("overrides");
  return classify(tab.url, tab.title || "", overrides);
}

async function updateBadge() {
  const { days = {} } = await chrome.storage.local.get("days");
  const d = days[dayKey(Date.now())];
  const m = Math.round((((d?.cats?.Social || 0) + (d?.cats?.Entertainment || 0))) / 60);
  chrome.action.setBadgeText({ text: m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` });
  chrome.action.setBadgeBackgroundColor({ color: m > 45 ? "#dc2626" : "#16a34a" });
}

async function refresh() {
  await loadState();
  const now = Date.now();
  if (st.cur) await record(st.cur, now);
  const next = await currentActivity();
  st.cur = next ? { ...next, start: now } : null;

  if (st.cur && BAD.has(st.cur.cat)) {
    if (!st.badSince) st.badSince = now;
    const mins = Math.round((now - st.badSince) / 60000);
    if (mins >= NUDGE_MIN && now - st.lastNudge >= NUDGE_MIN * 60000) {
      st.lastNudge = now;
      chrome.notifications.create("nudge-" + now, {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: `${mins} min of ${st.cur.cat.toLowerCase()}`,
        message: `${st.cur.label.slice(0, 70)} — is this on your job-hunt list? Back to DSA / resume / LinkedIn?`
      });
    }
  } else st.badSince = 0;

  await chrome.storage.session.set({ state: st });
  await updateBadge();
}

chrome.tabs.onActivated.addListener(() => run(refresh));
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if (tab.active && (info.url || info.title || info.audible !== undefined || info.status === "complete")) run(refresh);
});
chrome.windows.onFocusChanged.addListener(() => run(refresh));
chrome.idle.onStateChanged.addListener(() => run(refresh));
chrome.idle.setDetectionInterval(IDLE_SECONDS);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === "tick") run(refresh); });
chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create("tick", { periodInMinutes: 0.5 }); run(refresh); });
chrome.runtime.onStartup.addListener(() => { chrome.alarms.create("tick", { periodInMinutes: 0.5 }); run(refresh); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL("report.html") }));
