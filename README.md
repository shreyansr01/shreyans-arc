# Shreyan's Arc

> **Master the 8 patterns behind almost every LeetCode problem.**
> 37 high-yield problems. Zero duplicate grind.

[![Live Demo](https://img.shields.io/badge/Live_Demo-shreyans--arc.vercel.app-blue?style=flat-square)](https://shreyans-arc.vercel.app)
[![Firebase](https://img.shields.io/badge/Sync-Firebase-FFCA28?style=flat-square)](https://firebase.google.com/)

![Shreyan's Arc Preview](public/readme_home_page.png)

## The 8 Core Patterns

Instead of memorizing hundreds of questions, focus on the 8 tools that solve them:

1. **Hashmaps / Hashsets** — Look up what you've already seen instantly
2. **Two Pointers** — Walk two pointers across arrays or linked lists
3. **Sliding Window** — Grow or shrink a moving window over a sequence
4. **Modified Binary Search** — Cut the search space in half each step
5. **Stack & Prefix Sum** — Track running totals and recent values
6. **Heap / Priority Queue** — Grab the smallest or largest item fast
7. **BFS / DFS** — Explore trees, grids, and graphs step-by-step or deep first
8. **Memoization** — Cache answers so you never repeat the same work

## Features

- **Interactive Canvas:** Smooth pan, scroll/pinch zoom, and keyboard shortcuts (`+`, `-`, `0`, `Esc`).
- **37 Curated Problems:** Ordered Easy → Medium → Hard per pattern with direct LeetCode links.
- **Smart "Next Up":** Guides you to the next unsolved problem based on your active topic.
- **1-Click Pattern Reset:** Clear progress for any pattern with one click.
- **Offline-First + Optional Cloud Sync:** Saves locally in your browser automatically; optional Google sign-in syncs progress via Firestore (lazy-loaded only when configured).

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS · Firebase (Auth & Firestore) · Vercel

## Getting Started

```bash
git clone https://github.com/shreyansr01/shreyans-arc.git
cd shreyans-arc
npm install
npm run dev
```

Works out of the box in guest mode using `localStorage`. To enable Google sign-in and cloud sync, copy `.env.example` to `.env` and add your Firebase credentials.

**Scripts:** `npm run dev` · `npm run typecheck` · `npm run build` · `npm run preview`

## Author

**Shreyan Sardar** · [Portfolio](https://shreyansr.vercel.app/) · [GitHub](https://github.com/shreyansr01) · [LinkedIn](https://www.linkedin.com/in/shreyansardar/)
