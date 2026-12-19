# Shreyan's Arc

> **Learn the 8 patterns behind most coding interview problems.**
> 37 curated problems, no repeats.

[![Live](https://img.shields.io/badge/Live-shreyans--arc.vercel.app-blue?style=flat-square)](https://shreyans-arc.vercel.app)

![Shreyan's Arc Preview](public/readme_home_page.png)

## The 8 Core Patterns

Instead of grinding hundreds of random problems, focus on the 8 patterns that cover most of them:

1. **Hashmaps / Hashsets:** Look up what you've already seen in constant time.
2. **Two Pointers:** Move two pointers across arrays or linked lists.
3. **Sliding Window:** Grow or shrink a window over a sequence.
4. **Modified Binary Search:** Cut the search space in half each step.
5. **Stack & Prefix Sum:** Track running totals and recent values.
6. **Heap / Priority Queue:** Pull out the smallest or largest item fast.
7. **BFS / DFS:** Explore trees, grids, and graphs level by level or deep first.
8. **Memoization:** Cache answers so you never do the same work twice.

## Features

- **Interactive canvas:** Pan, scroll or pinch to zoom, and use keyboard shortcuts (`+`, `-`, `0`, `Esc`).
- **37 curated problems:** Ordered Easy to Hard per pattern with direct LeetCode links.
- **Next up cue:** Points you to the next unsolved problem in your active pattern (highlighted on the map too).
- **Undoable resets:** Clear a single pattern or all progress and undo right from the toast.
- **Local first, cloud optional:** Saves in your browser automatically. Optional Google sign-in syncs progress with Firestore (loaded only when configured).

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
