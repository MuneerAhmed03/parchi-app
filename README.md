# Parchi local review

Use compatible backend and frontend branches in both sibling repositories. Start the server using `../parchi/README.md` first. Use Node 22.22.0 or newer.

```sh
npx -y pnpm@9.15.9 install --frozen-lockfile
NEXT_PUBLIC_API_URL=http://localhost:8082 npm run dev
```

Open `http://localhost:3000` in four independent tabs, not duplicated tabs. A copied tab may inherit the original session and take over its seat. Use the same hostname as the server's `APP_ORIGIN`. For a phone, use the computer's LAN hostname in both settings and restart both apps. `NEXT_PUBLIC_API_URL` is inlined at build time. If omitted, the app expects a same-origin reverse proxy for the room endpoints and `/ws`.

## Review checklist

- Create a room and join three others using the invitation link. Confirm a fifth player gets a full-room message. Try a duplicate title with different case and spaces; correct it, then submit four distinct titles.
- Check each hand starts with four cards. Pass a card and check the next player has five. Refresh and verify the hand and turn persist.
- Stop and restart Node within 60 seconds without stopping Redis. Check automatic recovery. Close one tab and wait for the reservation to expire; join from a fresh tab and verify the replacement inherits that hand. Explicit Exit should make a seat available immediately.
- Collect exactly four matching cards, claim the win and verify the revealed title and room scores. All four connected players must vote for a rematch. Verify a vote can be withdrawn, and scores persist after dealing and refreshing. Leave and join a different room without reloading.

## Automated checks

Stop the frontend dev server before building. The browser test uses both checkouts, a dedicated Redis and ports 13000/18082. Build the backend first. The test starts and stops its own API and production Next.js processes.

```sh
npm test
npm run typecheck
npm --prefix ../parchi run build
NEXT_PUBLIC_API_URL=http://127.0.0.1:18082 npm run build
npx -y pnpm@9.15.9 exec playwright install chromium --only-shell
TEST_REDIS_URL=redis://127.0.0.1:16379 npm run test:e2e
```

Rebuild with the intended `NEXT_PUBLIC_API_URL` before using `npm start` outside the test. Standalone frontend CI runs unit tests, type checks, a normal production build and a Cloudflare Pages export. The cross-repository browser suite runs locally with the sibling backend repository.

Deploy the frontend to Cloudflare Pages using its GitHub integration and the `Next.js (Static HTML Export)` preset. Connect this repository with these settings.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | `pnpm run build` |
| Build output directory | `out` |

Configure these Pages build environment variables. Use the same export settings for preview builds if enabled.

```env
NODE_VERSION=22.22.0
PNPM_VERSION=9.15.9
STATIC_EXPORT=1
NEXT_PUBLIC_API_URL=https://parchi-api.nrdy.cc
```

`STATIC_EXPORT=1` makes Next.js produce the HTML, JavaScript and assets in `out`. A normal build with this variable unset or set to `0` supports the existing `npm start` and local browser tests. To check the Pages output locally, run the following command.

```sh
STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=https://parchi-api.nrdy.cc npm run build
```

After deployment, add `parchi.nrdy.cc` through the Pages project's Custom domains settings. Configure the backend with `APP_ORIGIN=https://parchi.nrdy.cc`. The frontend uses HTTPS for room requests and WSS for `/ws`. API URLs are public build settings and must contain no secrets. Changing `NEXT_PUBLIC_API_URL` requires a new build.

The production backend accepts the configured custom-domain origin. Games opened on a `pages.dev` or preview hostname need an explicit matching backend origin policy. Keep the production origin restricted when using preview deployments.

Rebuild without `STATIC_EXPORT=1` before running `npm start` or the existing browser tests. `next start` serves normal Next.js builds, while the Pages deployment serves the exported `out` directory directly.

## Solo and smaller tables

Use the matching computer-player backend branch before testing these controls. `Play solo` creates a private online game against three labeled computers. Write your slip to start; passing and THAPP stay manual. In a friends room, the host can choose `Start now` once all current humans are connected and have submitted titles. Open seats are filled by computers, while waiting for four friends remains available. Computer turns show a thinking state. Disconnects pause play rather than replacing a reserved human.

After a result, only humans vote; solo uses `Play again`. A friend may join a mixed room between rounds to replace a computer, choose a new title and vote. Joining a computer's seat during an active round is deferred with a retry-after-round message. Solo games have no invitations. Scores persist for the same seat across rematches.

Local review: try solo on a narrow phone viewport, pass once and watch the computers return the turn. Reload to resume. Try a two-person room in independent tabs, submit both titles and start with two computers. Close one human tab to check pausing, then reconnect within the grace period. Finally, verify the result, human-only rematch votes and score retention. The browser suite includes these paths and the existing four-human game checks; it needs the matching backend checkout and an isolated Redis database. Deploy the backend PR before the frontend PR. Neither PR needs production configuration changes.
