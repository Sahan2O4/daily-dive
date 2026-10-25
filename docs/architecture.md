# Architecture (for the assignment video)

```
Browser (frontend)  --HTTP/JSON-->  Express API (backend)  --SQL-->  MySQL (database)
                                          |
                                          +--HTTP-->  Marc Conrad Fish Game API
```

## Low coupling / high cohesion
- Each backend layer has one job: **routes** (URLs) -> **middleware** (checks) -> **controllers** (HTTP in/out)
  -> **services** (game rules) -> **repositories** (SQL). A layer only talks to the one below it.
- Only `integrations/fishApi.client.js` knows the external API. Only `repositories/` know SQL.
- On the frontend, only `api/httpClient.js` calls `fetch`; screens and 3D modules never call each other.
- `shared/gameData.js` holds badges, rods and spots once, used by both sides.

## Event-driven programming
- Frontend: `core/eventBus.js` carries game events (`cast`, `fish_caught`, `junk_thrown`, `fish_scared`...).
  The HUD, sounds and event log subscribe; the game code does not know they exist.
- Backend: `events/eventBus.js`. `score.service` emits `dive.submitted`; badges and logging react to it.

## Interoperability
- Our API speaks plain REST + JSON, so any client (web, mobile, Postman) can use it.
- The Fish Game API's JSON is converted to our own puzzle shape in one function (`toPuzzle`).
- Puzzles are cached in `daily_puzzles`, so everyone gets the same set even if the external API changes.

## Virtual identity
- Passwords are hashed with bcrypt; login returns a signed JWT.
- `middleware/auth.js` verifies the token on every protected route and sets `req.user`.
- Scores, streaks, badges and unlocked rods belong to that identity, and are checked on the server
  (e.g. you cannot equip a rod you have not earned).
