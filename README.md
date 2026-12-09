# Focus Ledger

A Chrome extension that records where your browser time goes, sorts it automatically, and shows you an end-of-day report. It is built for a job search: LeetCode, resume work, and job boards count as progress; feeds, Shorts, and streaming count as distraction.

Everything stays on your machine. There is no account and no server.

## What it tracks

Focus Ledger only counts time when Chrome is the front window, a normal `http` or `https` tab is active, and you are not idle. Idle means no keyboard or mouse for 2 minutes. A tab that is playing audio still counts while you are idle. Locking the screen, switching to another app, or sitting on `chrome://` pages pauses the clock.

A check runs about every 30 seconds, and also when you switch tabs, change a page, or focus the window. Sleep and long gaps are capped at 90 seconds, so a closed laptop does not get billed as an afternoon on one site. History is kept for the last 60 days in `chrome.storage.local`.

## Categories

| Category | Counts as | Examples |
| --- | --- | --- |
| Job Search | Productive | Naukri, Indeed, Wellfound, Glassdoor, Instahyre, Internshala |
| Learning | Productive | LeetCode, NeetCode, GeeksforGeeks, MDN, freeCodeCamp, Coursera |
| Building | Productive | GitHub, localhost, Vercel, Figma, Google Docs, Claude, ChatGPT |
| Social | Distraction | X, Instagram, Reddit, WhatsApp, the LinkedIn feed |
| Entertainment | Distraction | Netflix, Hotstar, Spotify, Twitch, most YouTube videos |
| Other | Neither | Anything not listed in [`rules.js`](rules.js) |

Two sites use path and title rules instead of a single domain label:

- **YouTube.** Shorts are Entertainment. A watch or live page is Learning when the title looks like a tutorial, DSA, interview prep, or a programming topic, and Entertainment otherwise. Home and search stay Other.
- **LinkedIn.** Jobs, profile, messaging, network, company, and school pages are Job Search. The feed is Social.

The full domain list and the YouTube title pattern live in [`rules.js`](rules.js). Edit that file to add sites or change a label.

## The toolbar badge

The extension icon shows today’s Social plus Entertainment time. Under an hour it reads minutes (`12m`). After that it reads hours and minutes (`1h05`). The badge is green at 45 minutes or less and red above that.

## The nudge

After 15 continuous minutes in Social or Entertainment, a notification asks whether that page is on your job-hunt list. It repeats at most once every 15 minutes while the streak continues. Switching back to a productive tab resets the streak.

## The report

Click the extension icon to open today’s report. Pick another date at the top. The shots below are one real day, top to bottom.

### Today at a glance

Browser time, productive time, and distraction time, then a bar for each category.

![Today at a glance and category bars](docs/2.png)

### Hour by hour

A stacked chart of the day, then every Social or Entertainment stretch of 5 minutes or more and the sites that filled it.

![Hour by hour and distraction stretches](docs/1.png)

### Coach

Checks the day against your targets and names the biggest sink, the longest slip, and the hour you drift most.

![Coach notes and the start of top sites](docs/3.png)

### Top sites and the last 7 days

The longest sites and videos. Change a site’s category in the dropdown; the new label applies from then on. YouTube and LinkedIn stay on their built-in rules. Under that, the last 7 stored days show productive, distraction, and total time.

![Top sites and the last 7 days](docs/4.png)

Default targets, in [`report.js`](report.js):

| Goal | Target |
| --- | --- |
| Job Search | 120 minutes |
| Learning | 150 minutes |
| Building | 60 minutes |
| Distraction | 45 minutes or less |

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Pin Focus Ledger if you want the badge in the toolbar.

After you edit `rules.js` or `report.js`, click the reload icon on the extension card.

Chrome will ask for these permissions: tabs (the active URL and title), idle, alarms, storage, and notifications.

## Privacy

URLs, titles, and time segments never leave the browser. Category overrides and daily totals are stored locally. Uninstalling the extension removes that data.
