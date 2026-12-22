# Parchi local review

Use `integration/robustness` in both sibling repositories. Start the server using `../parchi/README.md` first. Use Node 22.22.0 or newer.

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

Rebuild with the intended `NEXT_PUBLIC_API_URL` before using `npm start` outside the test. Standalone frontend CI runs unit tests, type checks and a production build. The cross-repository browser suite is local until the matching server branch is published.
