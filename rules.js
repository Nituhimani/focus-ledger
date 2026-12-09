// ---- EDIT THIS FILE to tune how things are categorized ----
export const CATS = ["Job Search", "Learning", "Building", "Social", "Entertainment", "Other"];
export const PRODUCTIVE = new Set(["Job Search", "Learning", "Building"]);
export const BAD = new Set(["Social", "Entertainment"]);
export const NO_OVERRIDE = new Set(["youtube.com", "linkedin.com"]); // these use smarter rules below

const DOMAIN = {
  // learning / DSA
  "leetcode.com": "Learning", "neetcode.io": "Learning", "geeksforgeeks.org": "Learning",
  "codeforces.com": "Learning", "hackerrank.com": "Learning", "codechef.com": "Learning",
  "stackoverflow.com": "Learning", "developer.mozilla.org": "Learning", "w3schools.com": "Learning",
  "freecodecamp.org": "Learning", "coursera.org": "Learning", "udemy.com": "Learning",
  "interviewbit.com": "Learning", "takeuforward.org": "Learning", "medium.com": "Learning",
  "dev.to": "Learning", "docs.anthropic.com": "Learning",
  // building / portfolio / resume
  "github.com": "Building", "vercel.com": "Building", "netlify.com": "Building", "localhost": "Building",
  "claude.ai": "Building", "chatgpt.com": "Building", "console.anthropic.com": "Building",
  "docs.google.com": "Building", "canva.com": "Building", "figma.com": "Building", "overleaf.com": "Building",
  // job search
  "naukri.com": "Job Search", "indeed.com": "Job Search", "wellfound.com": "Job Search",
  "glassdoor.com": "Job Search", "instahyre.com": "Job Search", "internshala.com": "Job Search",
  "cutshort.in": "Job Search", "foundit.in": "Job Search", "hirist.tech": "Job Search",
  // social
  "x.com": "Social", "twitter.com": "Social", "instagram.com": "Social", "facebook.com": "Social",
  "reddit.com": "Social", "whatsapp.com": "Social", "snapchat.com": "Social", "threads.net": "Social",
  // entertainment
  "netflix.com": "Entertainment", "primevideo.com": "Entertainment", "hotstar.com": "Entertainment",
  "spotify.com": "Entertainment", "jiosaavn.com": "Entertainment", "gaana.com": "Entertainment",
  "twitch.tv": "Entertainment", "music.youtube.com": "Entertainment", "9gag.com": "Entertainment"
};

// YouTube titles matching this = Learning. Everything else on a watch page = Entertainment.
const LEARN = /\b(tutorial|course|lecture|dsa|leetcode|algorithms?|data structures?|system design|mock interview|coding interview|interview (prep|questions)|resume|cv|linkedin|claude code|claude|react|next\.?js|node\.?js|python|java|javascript|typescript|sql|apis?|github|git|docker|aws|machine learning|llm|prompt(ing)?|coding|programming|full course|crash course|roadmap|placements?|neetcode|striver|apna college|freecodecamp|cs50|backend|frontend|full ?stack|projects?|portfolio|open source|aptitude|oops|dbms)\b/i;

function lookup(host) {
  const parts = host.split(".");
  for (let i = 0; i < parts.length; i++) {
    const h = parts.slice(i).join(".");
    if (DOMAIN[h]) return DOMAIN[h];
  }
  return null;
}

export function classify(url, title = "", overrides = {}) {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "");
  const path = u.pathname;

  if (host === "youtube.com" || host === "m.youtube.com") {
    const clean = title.replace(/^\(\d+\)\s*/, "").replace(/\s*-\s*YouTube$/, "").trim();
    if (path.startsWith("/shorts")) return { cat: "Entertainment", label: "YouTube Shorts", host: "youtube.com" };
    if (path === "/watch" || path.startsWith("/live")) {
      const cat = LEARN.test(clean) ? "Learning" : "Entertainment";
      return { cat, label: clean || "YouTube video", host: "youtube.com" };
    }
    return { cat: "Other", label: "YouTube (home/search)", host: "youtube.com" };
  }

  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    if (/^\/(jobs|in\/|messaging|mynetwork|company|school|premium|post)/.test(path))
      return { cat: "Job Search", label: "LinkedIn (jobs / profile / network)", host: "linkedin.com" };
    return { cat: "Social", label: "LinkedIn (feed scrolling)", host: "linkedin.com" };
  }

  if (overrides[host]) return { cat: overrides[host], label: host, host };
  return { cat: lookup(host) || "Other", label: host, host };
}
