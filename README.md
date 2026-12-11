<div align="center">

# ⚡ GloryMeter

### *Track your YouTube playlist grind & master DSA patterns in one tactical dark workspace.*

[![Live Website](https://img.shields.io/badge/Live%20Demo-glorymeter.vercel.app-00F0FF?style=for-the-badge&logo=vercel&logoColor=070B10)](https://glorymeter.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js%2016-0E151F?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-0E151F?style=for-the-badge&logo=typescript&logoColor=00F0FF)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-0E151F?style=for-the-badge&logo=tailwind-css&logoColor=00FF9D)](https://tailwindcss.com)
[![Supabase Optional](https://img.shields.io/badge/Cloud_Sync-Optional_Supabase-0E151F?style=for-the-badge&logo=supabase&logoColor=00FF9D)](./supabase/schema.sql)

<br />

🚀 **Live Deployment:** **[https://glorymeter.vercel.app](https://glorymeter.vercel.app)**

</div>

---

## 🎯 About GloryMeter

Most developers bookmark 60-video YouTube playlists and solve scattered DSA problems without seeing how patterns connect—or where their daily consistency stands.

**GloryMeter** combines a **YouTube Playlist Gauntlet** and an interactive **DSA Pattern Skill Tree** into a fast, local-first **"Tactical Cyber-Cyan & Electric Mint"** workspace designed for daily execution.

---

## ✨ Core Features

### 1. 📺 YouTube Playlist Tracker & Dopamine Engine
- **Zero-API-Key Extraction:** Paste any YouTube playlist URL or ID to fetch titles, durations, thumbnails, and channel info server-side via `/api/playlist` (with URL font auto-correction and 1-click YouTube video launch icons).
- **Deadline Pacing & Watch-Time Engine:** Set target days (e.g., *45 videos in 15 days*), track daily pace, and watch cumulative watch time climb (`Hours Conquered`).
- **GitHub-Style Grind Heatmap:** 10-week visual activity grid tracking daily completions and highlighting your personal best day.
- **RPG Rank Progression:** Climb from **Rank E: The Initiate** (`0–24%`) up to **Rank S+: Glory Achieved** (`100%`) with Web Audio mechanical feedback and `canvas-confetti` celebrations.
- **Proof of Grind & Brain Dump Vault:** Add 1-line takeaways per video, export Markdown notes via the **Knowledge Vault**, or download a high-res PNG trophy card (`html-to-image`).

### 2. 🌳 Interactive DSA Pattern Skill Tree
- **Visual Node Roadmap:** Custom curved SVG node-tree layout branching from topic root down through custom pattern nodes (pre-seeded with a **Dynamic Programming** topic and 9 core pattern branches).
- **State-Driven Visual Hierarchy:**
  - `0%` unstarted branches recede in muted obsidian slate.
  - `1–99%` in-progress nodes and SVG connectors illuminate in **Electric Cyan (`#00F0FF`)**.
  - `100%` mastered nodes glow in **Neon Mint (`#00FF9D`)**.
- **Full-Screen Pattern Workspace:** Click any branch to log problems with LeetCode links, solved status, approach tags (`Top-Down`, `Bottom-Up`, `Space-Optimized`), **Needs Revision** ★ filter, and **Blind Recall** blur mode.

### 3. 📝 Notion-Style Markdown, KaTeX Math & Inline Code Editor
- **Rich Study Notes Renderer:** Powered by `react-markdown`, `remark-gfm`, `remark-math`, and `rehype-katex` for bordered tables, checklists, callouts, nested bold code (e.g. **`check(i, i)`**), and LaTeX complexity formulas like `$O(n^2)$` or `$n \times n$`.
- **LLM Copy-Paste Normalization:** Automatically repairs split Markdown table rows containing `<br>` + blank lines (common when pasting from AI assistants) without breaking C++/Java generics like `vector<int>`.
- **Syntax-Highlighted Code Blocks:** Custom tokenizer supporting **Python, C++, Java, JavaScript, TypeScript, Go, and Rust** with live language switching, copy button, and **click-to-edit code blocks** directly inside rendered notes (with real-time auto-save).

### 4. 🔒 Local-First Privacy + JSON Backup + Optional Cloud Sync
- **Browser-Only by Default:** Opens straight into **Local Mode (`localStorage`)**—no account required, no tracking, and zero login friction.
- **1-Click JSON Backup:** Export and restore all playlists, custom DSA trees, and problem notes locally via JSON files.
- **Optional Supabase Cloud Sync:** Sign in optionally (Email & Password or Magic Link) to sync across devices with Postgres Row-Level Security (`auth.uid() = user_id`), debounced auto-sync, conflict-free merging, and a **Sign Out & Clear Local Copy** option for shared PCs.

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack) & React 19
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling & Motion:** [Tailwind CSS v4](https://tailwindcss.com/), [Framer Motion](https://www.framer.com/motion/), [Lucide React](https://lucide.dev/)
- **Notes & Math Engine:** `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`
- **Exports & Feedback:** `html-to-image`, `canvas-confetti`, Native Web Audio API
- **Optional Cloud Sync:** `@supabase/supabase-js` (Supabase Auth + Postgres JSONB with RLS)
- **Hosting:** [Vercel](https://vercel.com)

---

## 💻 Local Development

GloryMeter runs **100% locally out of the box** without configuring any database or API keys:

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

## ☁️ Enabling Optional Cloud Sync (Supabase)

If you want multi-device sync in addition to Local Mode:

1. Create a free project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql) to create the `glorymeter_vaults` table and Row-Level Security policies.
3. Add these environment variables to `.env.local` (and Vercel Project Settings if deploying):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

---

## 🌐 Live URL

👉 **[https://glorymeter.vercel.app](https://glorymeter.vercel.app)**
