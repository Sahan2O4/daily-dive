# Daily Dive REST API (v1)

Base URL: `http://localhost:4000/api/v1`. Protected routes need `Authorization: Bearer <token>`.
Errors always look like `{ "error": "message" }`.

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/auth/register` | - | Create an account, returns `{ token, user }` |
| POST | `/auth/login` | - | Log in, returns `{ token, user }` |
| GET | `/puzzles/today` | yes | Today's 5 puzzles (same for everyone) |
| POST | `/dives` | yes | Submit 5 answers; server checks them, updates streak, awards badges |
| GET | `/users/me` | yes | Profile: streak, accuracy, total score, badges |
| GET | `/gear` | yes | Equipped rod and spot, and which rods are unlocked |
| PUT | `/gear` | yes | Change rod or spot (`{ rodId?, envId? }`); locked rods are refused |
| GET | `/leaderboard?mode=today\|all` | - | Top scores |
