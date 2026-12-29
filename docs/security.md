# Security

## What protects the game

| Risk | Protection | Where |
|---|---|---|
| Made-up scores | Server checks the answers, uses the rod and spot from its own database and limits spare casts to what the rules allow; one result per player per day, even with two requests at once | `services/score.service.js`, `shared/gameData.js` (`maxSpareCasts`) |
| Forged logins | Refuses missing or well-known `JWT_SECRET` values; only HS256 tokens are accepted; `npm run secret` creates a random one | `config/env.js`, `middleware/auth.js`, `scripts/makeSecret.js` |
| Fake Google logins | Google's signature, the intended website and the expiry time are checked on the server; only Google's account id is stored | `integrations/google.client.js` |
| Password guessing | bcrypt, 8+ characters for new accounts, 10 wrong tries per account and 20 per visitor in 15 minutes, same answer and same time for unknown names | `middleware/rateLimit.js`, `routes/auth.routes.js`, `services/auth.service.js` |
| Public sample accounts | Sample players have no usable password | `database/seed.sql` |
| SQL injection | Every query uses `?` placeholders; every input is checked for type and size | `repositories/`, `routes/` |
| Script injection (XSS) | Names are shown as text only; the built game's Content-Security-Policy runs only its own scripts | `frontend/vite.config.js` |
| Flooding | 300 requests per 5 minutes per visitor, 10 kB request limit, one shared puzzle download | `app.js`, `services/puzzle.service.js` |
| Bad data from the Fish Game API | Time limit and strict check of the reply before saving | `integrations/fishApi.client.js` |
| Leaking details | Unknown errors show a general message; details stay in the server log | `middleware/errorHandler.js` |
| Database break-in | Hosting refuses MySQL root; a limited account can only read and write rows | `database/create-user.sql` |

## Known limits

- The browser has to know how many fish to draw, so a skilled cheater can read the answers. They can reach the
  normal top score, but not more. Fixing this fully would mean running the fishing itself on the server.
- The login token is kept in the browser (`localStorage`). An HttpOnly cookie would be stronger.
- Rate limits are kept in memory: they reset when the server restarts and are not shared between several servers.
- The Fish Game API is called over plain HTTP.

## Before hosting

The setup in `docs/hosting.md` already does all of this except creating a limited database account.

1. `NODE_ENV=production`, `CLIENT_ORIGIN` = the real address, `TRUST_PROXY=1` if the host uses a proxy.
2. `npm run secret` and the account from `database/create-user.sql`. The server will not start without them.
3. HTTPS only. Serve the output of `npm run build`, never `npm run dev`.
4. If the host lets you set headers for the website, add `X-Frame-Options: DENY`.
