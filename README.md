<div align="center">

# ⚡ GloryMeter

### *Track your playlist grind. Conquer watch hours. Achieve pure glory.*

[![Live Website](https://img.shields.io/badge/Live%20Demo-glorymeter.vercel.app-8b5cf6?style=for-the-badge&logo=vercel&logoColor=white)](https://glorymeter.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js%2016-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

<br />

🚀 **Live Deployment:** **[https://glorymeter.vercel.app](https://glorymeter.vercel.app)**

</div>

---

## 🎯 About GloryMeter

Most people bookmark 60-video YouTube playlists (DSA, Web Dev, System Design, Machine Learning) and abandon them by video 4. 

**GloryMeter** is built for solo grinders who want to turn tutorial hell into an addictive, documented gauntlet. Paste any YouTube playlist, set a deadline (e.g. *conquer 45 videos in 15 days*), log daily completions, and unlock continuous dopamine feedback as you climb the ranks.

---

## ✨ Features

### 1. 🎯 Direct YouTube Playlist Extraction
- Paste any YouTube playlist URL or ID.
- Fetches all video titles, durations, thumbnails, and channel info server-side — **zero YouTube API keys required**.
- **Auto-corrector:** Automatically detects and fixes URL font confusion (like uppercase `I` vs lowercase `l`).
- Direct 1-click YouTube launch icon on every video row.

### 2. 🟩 GitHub-Style Grind Heatmap
- Visual 10-week activity matrix right inside your playlist.
- Every completed video colors the matrix cells.
- Highlights your **Best Day record** (e.g. `🔥 Best: 5 vids/day`) and overall consistency.

### 3. ⚔️ RPG Rank & Tier Progression
Watch your title upgrade as your completion percentage climbs:
- `0% - 24%` → 🥉 **Rank E: The Initiate** *(“The journey of a thousand hours begins with one video”)*
- `25% - 49%` → ⚔️ **Rank C: Grind Soldier** *(“Momentum unlocked. Keep swinging”)*
- `50% - 74%` → 🔥 **Rank B: Discipline Demon** *(“Halfway through the gauntlet. No excuses”)*
- `75% - 99%` → 💎 **Rank A: Ascended Master** *(“Glory is within striking distance”)*
- `100%` → 👑 **Rank S+: Glory Achieved** *(“Certified Grind Conqueror”)*

### 4. ⏱️ "Hours of Life Conquered" Watch-Time Engine
- Automatically parses durations into cumulative watch time.
- See your real grind impact: e.g. `14h 28m / 36h 10m Conquered`.
- Aggregates your lifetime study hours across all playlists on the dashboard.

### 5. 🧾 Shareable "Proof of Grind" Trophy Card
- Generates a high-res, luxury dark aesthetic achievement card.
- Displays Playlist, Verified Timestamp, Watch Hours Conquered, Final Rank, and Streak.
- **1-Click Download as PNG** (`html-to-image`) ready to flex on X/Twitter, LinkedIn, or Discord.
- Pre-formatted "Copy Flex Text" button.

### 6. 📝 1-Line "Brain Dump" & Knowledge Vault
- Tap the message icon next to any video to jot down a 1-sentence key takeaway while studying.
- Open the **🧠 Knowledge Vault** modal to search, review, or copy your complete study cheatsheet in Markdown format with one click.

### 7. 🔊 Sensory Audio Punch & Confetti
- **Mechanical Web Audio feedback:** Crisp mechanical tick/pop on checkmarks using zero-dependency browser Web Audio API.
- **Ascending chime:** Level-up audio cue when hitting rank milestones.
- **Glory celebration:** Screen-wide golden confetti burst (`canvas-confetti`) when you hit 100%.

### 8. 🔒 100% Client-Side Privacy
- No accounts, no sign-ups, no tracking cookies.
- All playlist configurations, progress states, and notes are stored strictly in your browser's `localStorage`.

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Graphics Export:** [`html-to-image`](https://github.com/bubkoo/html-to-image)
- **Effects:** [`canvas-confetti`](https://github.com/catdad/canvas-confetti)
- **Audio Engine:** Native Browser Web Audio API (Synthesizer)
- **Hosting:** [Vercel](https://vercel.com)

---

## 💻 Local Development

Clone the repo and run the dev server locally:

```bash
# 1. Clone the repository
git clone https://github.com/deeep8008/GloryMeter.git

# 2. Enter project directory
cd GloryMeter

# 3. Install dependencies
npm install

# 4. Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Live URL

👉 **[https://glorymeter.vercel.app](https://glorymeter.vercel.app)**

---

## 📄 License

MIT License — Feel free to fork, customize, and track your grind!
