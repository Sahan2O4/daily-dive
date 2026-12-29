# AI assistance and external code

The assignment asks for any code from other people, websites or LLMs to be referenced. This file lists
the parts of Daily Dive that were written or changed with the help of **Claude** (Anthropic's AI
assistant). The files themselves also carry a short comment where the AI wrote a whole section.

## Written or changed with Claude's help (November 2026)

| Change | Files |
|---|---|
| Reduced the daily game from 5 puzzles to 3: puzzle count, answer check, Sharp Eyes badge rule, screen text, menu buoys, fish speed list | `shared/gameData.js`, `backend/src/routes/dive.routes.js`, `backend/src/services/badge.service.js`, `backend/src/services/puzzle.service.js`, `frontend/index.html`, `frontend/src/ui/screens.js`, `frontend/src/utils/day.js`, `frontend/src/world/gameData.js`, `frontend/src/world/world.js`, `docs/api.md` |
| Ship's wheel start button: fixed a CSS rule that squashed the wheel to zero height; button text now "Start dive" | `frontend/src/styles/main.css`, `frontend/src/ui/screens.js`, `frontend/index.html` |
| One looping background-music track, synthesized with the Web Audio API | `frontend/src/audio/soundManager.js` (music section) |
| How-to-play card, "?" help button and one-time tip popups | `frontend/src/ui/tutorial.js` (new file), `frontend/src/main.js` (one import line) |

## Visual refresh with Claude's help (December 2026)

| Change | Files |
|---|---|
| Sky, clouds, stars and northern lights; water with foam and reflections; shadows, glow and colour grade; automatic quality step-down on slower computers | `frontend/src/world/gfx/` (new: `palettes.js`, `pipeline.js`, `sky.js`, `water.js`, `terrain.js`, `models.js`) |
| New fish, junk, rocks, dock, trees, grass and fisherman; camera angle; scenery moved to the far shore | `frontend/src/world/gfx/models.js`, `frontend/src/world/gfx/terrain.js`, `frontend/src/world/world.js`, `frontend/src/world/gameData.js` (fish colours only) |
| New look for the HUD, buttons, cards and menus; small HUD animations | `frontend/src/styles/theme.css` (new), `frontend/src/ui/hudFx.js` (new), `frontend/src/main.js`, `frontend/index.html`, `frontend/src/ui/tutorial.js` (help button text) |
| Loading screen, wave at the start of a dive, picture cards for the fishing spots, drawn how-to-play scenes, stars, score count-up and confetti | `frontend/src/ui/transitions.js`, `spotCards.js`, `art.js`, `celebrate.js` (new), `frontend/src/assets/spots/` (pictures taken from the game itself), `frontend/src/ui/screens.js`, `frontend/index.html` |
| Fixed the profile adding 5 puzzles instead of 3 after a dive | `frontend/src/state/clientState.js` |
| Security review and fixes, listed in `docs/security.md` | most files in `backend/src/`, `backend/scripts/makeSecret.js`, `database/`, `shared/gameData.js`, `frontend/vite.config.js`, `frontend/src/api/httpClient.js`, package updates |
| Top-down camera and easier catching: aim measured at fish depth, casts lead moving fish, fish swim around rocks | `frontend/src/world/world.js`, `frontend/src/ui/screens.js` |
| "Continue with Google" login with name choice, privacy page, one-server hosting setup | `backend/src/integrations/google.client.js`, `frontend/src/ui/googleLogin.js`, `frontend/public/privacy.html`, `render.yaml`, `docs/hosting.md` (new); login files in `backend/src/`, `backend/src/app.js`, `backend/scripts/dbSetup.js`, `database/schema.sql`, `frontend/vite.config.js` |
| Full interface redesign (sardine-tin look), drawn badges and avatars, tutorial card deck for every new account | `frontend/index.html`, `frontend/src/styles/` (`fonts.css`, `base.css`, `game.css`, `menus.css` replace `main.css` and `theme.css`), `frontend/src/ui/` (`tin.js`, `badgeArt.js` new; `screens.js`, `tutorial.js`, `art.js`, `celebrate.js` changed). Fonts: Lilita One and Figtree, both SIL Open Font License |

## Other AI help or external code (add anything else here)

- (Write here any other help you used for the rest of the project: other AI tools, other students, websites.)

## External services and libraries

- Marc Conrad's Fish Game API (`http://marcconrad.com/uob/fish/api.php`): the source of the daily puzzles.
- Google Identity Services: the "Continue with Google" button.
- npm libraries: three.js, Vite (frontend); Express, mysql2, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, dotenv, jose (backend).
