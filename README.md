# Daily Health

A private tracker for 75 Hard style challenges, with your own tasks, length and rules. No account and no server: everything you log, photos included, stays on the device you use.

## Run it on your computer

Needs Node 20 or newer.

    npm install
    npm run dev

Open the address it prints (usually http://localhost:5173).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Checks types and builds the finished app into `dist/` |
| `npm run phone` | Builds, then serves the app to your Wi-Fi |
| `npm run deploy` | Tests, builds and publishes to GitHub Pages |
| `npm test` | Tests dates, day rollover, challenge rules, timers, statistics and upgrades from older data |

## Try it on your iPhone over Wi-Fi

1. Run `npm run phone` and keep it running.
2. On the iPhone, on the same Wi-Fi, open the "Network" address it prints in Safari.

This is for trying it out. It only works while your computer is on, and nothing is stored for offline use, because iPhones allow that only over https.

## Install it for daily use

1. Run `npm run deploy`. It publishes to https://trevorperez10.github.io/daily-health/ (any other static https host works too: upload `dist/`).
2. Open that address in Safari, tap Share, then Add to Home Screen.
3. Start tracking from the home screen icon. It keeps its own data, separate from Safari's.

The host only serves the app's code. Your habits and history never leave the phone.

If you change address later, use Plan > Save a backup on the old one and Restore from a backup on the new one, since data belongs to the address it was saved under.

## How it's organised

- `src/logic.ts`: the challenge, scores, timers, statistics and day rollover, all calculated from saved days
- `src/store.ts`: saving to localStorage and moving to the next day at local midnight
- `src/photos.ts`: progress photos, kept in IndexedDB
- `src/defaults.ts`: the starting rules (My 75, 75 Hard, 75 Medium, 75 Soft) and their tasks
- `src/scene.ts` and `src/share.ts`: the mountain, and the picture you can share
- `src/screens/`: Today, Progress, Photos, Plan, setup and the task editor
- `src/components/`: task tiles and shared controls
- `src/sw.js` and `vite.config.ts`: offline support
