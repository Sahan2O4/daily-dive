# Daily Dive

CIS045-3 Distributed Service Architectures. A 3D fishing game built on the Marc Conrad Fish Game API.

## Folder structure

```
daily-dive/
├── frontend/                 Vite + three.js client
│   ├── index.html            HUD markup + all screen <section>s
│   ├── prototype/index.html  the original single-file prototype (kept only as a reference)
│   └── src/
│       ├── main.js           entry point: imports world.js, screens.js, soundManager.js
│       ├── core/              eventBus (pub/sub), event names, session (JWT storage)
│       ├── api/                httpClient (the only place that calls fetch), authApi,
│       │                       gameApi, puzzleCache (caches GET /puzzles/today)
│       ├── state/
│       │   └── clientState.js  async wrapper around the backend API + a small cache of
│       │                       "the logged-in player" — this is what replaced the old
│       │                       prototype's synchronous, localStorage-only `Backend` mock
│       ├── world/
│       │   ├── gfx/            how things look: palettes, sky, water, models, terrain, final render
│       │   ├── world.js        the whole three.js world: renderer, camera, pond water,
│       │   │                   all 5 environments' scenery, fish AI, junk-distraction
│       │   │                   mechanic, rod/cast physics, basket, 3D fisherman, bubbles,
│       │   │                   the underwater 3D menu (boat/dock/buoys/rod rack/island
│       │   │                   map/telegraph lever), and the render loop
│       │   └── gameData.js     BADGES / ENVS / RODS visual data (colours, names, perks)
│       ├── ui/
│       │   ├── screens.js      every screen's DOM rendering + its event listeners
│       │   │                   (login, home, gear, spot-picker, leaderboard, profile, summary)
│       │   └── dom.js          $()/el() helpers
│       ├── audio/
│       │   └── soundManager.js Web Audio sound effects (see "Sound effects" below)
│       ├── utils/              rng.js (mulberry32/hash), day.js (today's date + the
│       │                       debug day-jump used to test streaks without waiting)
│       ├── styles/main.css
│       └── assets/
├── backend/                  Node.js + Express REST API
│   ├── requests.http         try every endpoint from VS Code (REST Client extension)
│   ├── scripts/dbSetup.js
│   └── src/
│       ├── server.js / app.js
│       ├── config/           reads .env
│       ├── routes/           URL -> controller (the API surface)
│       ├── middleware/       auth (JWT), validate, rate limit, logger, errors
│       ├── controllers/      HTTP in/out only
│       ├── services/         game rules: auth, puzzles, scoring/streaks, badges, gear, leaderboard
│       ├── repositories/     all SQL lives here
│       ├── integrations/     fishApi.client.js (only file that calls the external API)
│       ├── events/           server event bus + listeners
│       ├── database/         MySQL connection pool
│       └── utils/
├── database/                 schema.sql, seed.sql
├── shared/                   gameData.js (badges, rods, spots, points) used by both sides
└── docs/                     api.md, architecture.md, security.md, hosting.md (putting it online)
```

### Why `world.js` and `screens.js` are big files, not many small ones

An earlier pass at this scaffold split the 3D code into ~20 tiny per-feature stub files
(`scene/pond.js`, `game/fish.js`, `menu/rodRack.js`, ...). Once the prototype's actual code
was ported in, that split turned out to be artificial: the renderer, camera, water, fish AI,
rod physics, basket and the 3D menu all read and write the same handful of shared variables
(`scene`, `camera`, `hook`, `tip`, `basket`, `ROCKS`, the `G`/`C` game-state objects, etc.) in
one continuous closure, so breaking it into files that each import the others' internals would
have added import plumbing without adding real separation. The split that *is* real and matches
the assignment's low-coupling/high-cohesion requirement is: **world.js never imports screens.js**
(only the other way around) — the 3D world doesn't know the DOM UI exists, it only announces
things on the event bus (`bus.emit('fish_caught', ...)`, `'badge_unlocked'`, etc.) and screens.js
(plus soundManager.js) react to those events. Everything backend-facing (auth, scoring, gear,
leaderboard) is already its own small file on both sides, same as before.

## Sound effects

`src/audio/soundManager.js` synthesizes every sound effect on the fly with the Web Audio API —
oscillators and filtered noise bursts shaped with gain envelopes. Nothing is downloaded, so
there's no audio file folder and no CDN dependency. It only *listens* on the existing event bus
(the same `cast`, `hook_landed`, `fish_caught`, `fish_scared`, `junk_hooked`, `badge_unlocked`,
`rod_unlocked`, `telegraph_rung`, `dive_finished`, etc. events the game already emitted), so
`world.js` and `screens.js` needed zero changes for sound to work. A speaker button in the top
HUD bar (🔊/🔇) mutes/unmutes; the choice is remembered per-browser.

## Run it

Needs Node 18+ and MySQL 8 (XAMPP / MySQL Workbench is fine).

```bash
npm run install:all
cp backend/.env.example backend/.env     # then set DB_PASSWORD and JWT_SECRET
npm run db:setup
npm run dev:backend                      # http://localhost:4000
npm run dev:frontend                     # http://localhost:5173 (second terminal)
```

Open `daily-dive.code-workspace` in VS Code for a multi-root view, and `backend/requests.http`
(REST Client extension) to try the API.

## Status
- Backend: every endpoint implemented (auth, puzzles, dives, gear, leaderboard, user profile),
  server-authoritative scoring (the client sends raw per-puzzle catch counts, not a score — the
  server recomputes it against its own cached puzzle solutions), badge/rod unlocking, streaks.
- Frontend: the full game is ported from the prototype into the modular structure above — 3D
  world, all 5 environments, all screens, sound effects. `npm run build` (inside `frontend/`)
  compiles it with no errors. It has been smoke-tested in a headless browser against
  `vite preview` (renders the 3D menu + login screen, no console errors) but **not** end-to-end
  against a live MySQL database, since this dev environment has no MySQL — do that first when
  you copy it in (see "Run it" above and "Copying this into your project" below).

## Copying this into your own VS Code project

If you already have a `daily-dive` (or similarly named) folder open in VS Code from an earlier
scaffold, replace it wholesale with this one — it's the same layout, just filled in. Otherwise:

1. Copy the **entire `daily-dive/` folder** (everything in this zip) into your VS Code workspace,
   e.g. `C:\Users\you\Projects\daily-dive` or `~/Projects/daily-dive`. Open that folder in VS Code
   (`daily-dive.code-workspace` for a multi-root view of frontend/backend/database separately).
2. In a terminal, from the `daily-dive/` root:
   ```bash
   npm run install:all
   ```
3. Set up MySQL (XAMPP, MySQL Workbench, or a local `mysql` install all work):
   ```bash
   cp backend/.env.example backend/.env
   ```
   Open `backend/.env` and set `DB_PASSWORD` to your MySQL root password ). Then:
   ```bash
   npm run secret --prefix backend   # writes a random JWT_SECRET into .env
   npm run db:setup
   ```
   This runs `database/schema.sql` + `database/seed.sql` against your MySQL server.
4. Start both halves (two terminals):
   ```bash
   npm run dev:backend     # http://localhost:4000
   npm run dev:frontend    # http://localhost:5173
   ```
5. Open `http://localhost:5173` — register an account and play.

Nothing needs to be hand-copied file-by-file — the zip already matches the structure above 1:1.
