# Hosting Daily Dive

Render runs the server and hands out the game. TiDB Cloud Starter holds the database; it speaks MySQL. Both have free plans.
`render.yaml` in the project root already contains the settings.

## 1. Database (TiDB Cloud)

1. Sign up at <https://tidbcloud.com> and create a **Starter** instance, MySQL-compatible. Choose Singapore if it is offered (the server is there too).
2. Press **Connect**, choose the **Public** connection, and generate a password.
3. Keep these three values: host, username (it ends in `.root`), password. Do not put them on GitHub.

The tables are created by the server the first time it starts.

## 2. Google login

1. Open <https://console.cloud.google.com/auth/clients> and create a project.
2. Fill in the app name and your email. Choose **External** as the audience.
3. **Create client**, type **Web application**.
4. Under **Authorized JavaScript origins** add `http://localhost` and `http://localhost:5173`. No redirect address is needed.
5. Copy the **Client ID** (ends in `.apps.googleusercontent.com`). It is not secret. The client secret is not used.

On your own computer, put it in `backend/.env` as `GOOGLE_CLIENT_ID=...` and restart the backend.

## 3. Server (Render)

1. Sign up at <https://render.com> with GitHub.
2. **New > Blueprint**, then choose the `daily-dive` repository. Render reads `render.yaml` from the `main` branch.
3. Fill in the four values it asks for: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `GOOGLE_CLIENT_ID`.
4. When it is live, copy the address, for example `https://daily-dive.onrender.com`.

## 4. Tell Google the real address

1. In the Google client from part 2, add the Render address to **Authorized JavaScript origins**, without a `/` at the end.
2. On the **Audience** page press **Publish app**.

A change can take a few minutes to work.

## Good to know

- Render's free server sleeps after 15 minutes without visitors. The next visitor waits about a minute.
- Every push to `main` puts the new version online.
- Online the leaderboard starts empty: the sample players are only added on your own computer.
- Accounts made on your own computer are in your own database and do not exist online.
- If the Fish Game API is down for long, set `FISH_API_MOCK` to `true` in Render to make puzzles without it.
