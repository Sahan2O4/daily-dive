# Daily Dive REST API (v1)

Base URL: `http://localhost:4000/api/v1`. Protected routes need `Authorization: Bearer <token>`.
Errors always look like `{ "error": "message" }`.

| Method | Path | Auth | What it does |
|---|---|---|---|
| POST | `/auth/register` | - | Create an account, returns `{ token, user }` |
| POST | `/auth/login` | - | Log in, returns `{ token, user }` |
| GET | `/auth/google` | - | `{ clientId }` for the Google button, or `null` if it is not set up |
| POST | `/auth/google` | - | `{ credential }` from Google. Known player: `{ token, user }`. New player: `{ needsName: true }` |
| POST | `/auth/google/register` | - | `{ credential, username }`, creates the account, returns `{ token, user }` |
| GET | `/puzzles/today` | yes | Today's 3 puzzles (same for everyone) |
| POST | `/dives` | yes | Submit 3 answers; server checks them, updates streak, awards badges |
| GET | `/users/me` | yes | Profile: streak, accuracy, total score, badges |
| GET | `/gear` | yes | Equipped rod and spot, and which rods are unlocked |
| PUT | `/gear` | yes | Change rod or spot (`{ rodId?, envId? }`); locked rods are refused |
| GET | `/leaderboard?mode=today\|all` | - | Top scores |

Limits: 300 requests per 5 minutes; 10 wrong passwords per account per 15 minutes (`429`). New passwords need 8+ characters.
`POST /dives` takes `{ answers: [n,n,n], spareCasts, junkWasted, neverMiss }`; the rod and spot come from the saved gear.
