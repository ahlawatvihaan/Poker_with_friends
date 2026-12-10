# Poker With Friends — Development Log

Chronological record of all notable changes. Newest work is appended at the bottom.

---

## 2026-12-06 — Phase 0: Project scaffold (prior work)

- Created an **Expo SDK 58** app (React Native 0.88.1, React 19.3, TypeScript,
  Expo Router) in the repo root.
- Added planning docs:
  - `POKER_APP_OUTLINE.md`
  - `FUTURE_FEATURES.md`
  - `TECH_STACK.md`
- Configured `app.json` (app name, `com.pokerwithfriends.app`, `versionCode 1`),
  `eas.json` (preview APK + production AAB), and ESLint (`eslint-config-expo`).
- Verified initial scaffold: `expo-doctor` 20/20, `tsc`, lint, Android export.

---

## 2026-12-06 — Phase 1: Monorepo foundation

Converted the single-app repo into an **npm workspaces monorepo** so the app,
server, and shared packages use one TypeScript codebase.

### Moved (no content change)

- `app.json`, `assets/`, `src/`, `tsconfig.json`, `eas.json`, `eslint.config.js`
  → `apps/mobile/`
- Old root `package.json` split into a workspace root manifest and
  `apps/mobile/package.json`.

### Added

- `tsconfig.base.json` — shared strict TypeScript config
  (`strict`, `noUncheckedIndexedAccess`, bundler resolution).
- Root `package.json` with `workspaces: ["apps/*", "packages/*"]` and scripts:
  - `npm run mobile` / `android` / `ios` / `web`
  - `npm run server`
  - `npm test`, `npm run typecheck`, `npm run lint`, `npm run doctor`

### Changed

- `apps/mobile/app.json`:
  - `experiments.typedRoutes` → `false` (route types are generated at runtime;
    re-enable once the route set stabilizes).
  - Splash background → `#08130D` to match the app theme.
- `.gitignore`:
  - Ignore `coverage/`, `dist/`, `.turbo/`.
  - Ignore generated native folders under `apps/*/ios` and `apps/*/android`.
- Removed the old root `node_modules` / `package-lock.json` and regenerated the
  workspace install (`npm install`, 905 packages).
- Updated `AGENTS.md` with the monorepo layout and root commands.

---

## 2026-12-06 — Phase 2: Poker engine (`@poker/engine`)

Pure TypeScript, zero runtime dependencies, fully unit-tested.

### Added

- `packages/engine/src/card.ts`
  - `RankChar`, `Suit`, and branded `Card` string type (`"As"`, `"Td"`, …).
  - `createDeck()` — 52 unique cards.
  - `shuffle(items, rng)` — Fisher–Yates with an injectable RNG so tests are
    deterministic and the server can pass a CSPRNG.
  - `shuffledDeck()`.
- `packages/engine/src/hand.ts`
  - `evaluateHand()` for 5–7 cards (tries all 5-card combinations).
  - Category ranking: high card → pair → two pair → trips → straight → flush →
    full house → quads → straight flush.
  - Correct kicker tie-breaking, wheel (A-2-3-4-5) handling, and score encoding.
  - `compareHands()` and `describeHand()`.
- `packages/engine/src/index.ts` — public exports.
- `packages/engine/src/card.test.ts` — deck uniqueness, seeded shuffle,
  card-preservation tests.
- `packages/engine/src/hand.test.ts` — category ordering, royal flush, wheel,
  kickers, best-five-of-seven, straight flush in seven, ties.

### Verification

- `npm test` → **2 test files, 10 tests passing**.

---

## 2026-12-06 — Phase 3: Shared protocol (`@poker/protocol`)

Single source of truth for data crossing the network, validated with Zod.

### Added

- `packages/protocol/src/index.ts`
  - Constants: `PIN_LENGTH`, `MIN_PLAYERS`, `MAX_PLAYERS`, `CHAT_MAX_LENGTH`,
    `CLIENT_EVENT`, `SERVER_EVENT`.
  - `RoomSettingsSchema` + `DEFAULT_ROOM_SETTINGS`.
  - `PlayerSchema`, `RoomStatusSchema`, `RoomStateSchema`.
  - Client events: `create_room`, `join_room`, `leave_room`, `kick_player`,
    `start_game`, `chat_send` (discriminated union).
  - Server events: `error`, `room_state`, `chat_message` (discriminated union).
  - Exported inferred TypeScript types.

---

## 2026-12-06 — Phase 4: Authoritative server (`@poker/server`)

Fastify + Socket.IO, in-memory rooms for the first milestone.

### Added

- `apps/server/src/index.ts`
  - `GET /health` (returns ok, room count, timestamp).
  - Socket.IO using `client_event` / `server_event` envelopes; every payload is
    validated with `ClientEventSchema` before handling.
  - Room lifecycle:
    - **Create** — 6-digit PIN from `crypto.randomInt` (CSPRNG), host seat 0.
    - **Join** — validates PIN, room state, capacity, and duplicate names;
      assigns the lowest free seat.
    - **Leave** — removes player; transfers host to the next player, or closes
      the room when empty.
    - **Kick** — host-only; notifies and detaches the target socket.
    - **Start** — host-only; requires at least 2 players; sets `in_game`.
    - **Chat** — broadcasts to the room.
    - **Disconnect** — removes from lobby rooms; marks in-game players
      disconnected.
  - Configurable `PORT` (default `3001`) and `HOST` (default `0.0.0.0`).

### Verification

- Ran the server on port `3101`; `GET /health` returned
  `{"ok":true,"service":"poker-server","rooms":0,...}`.

---

## 2026-12-06 — Phase 5: Mobile UI

Runnable Expo Router app with the first screens and a local room store.

### Added

- `apps/mobile/src/theme.ts` — dark green felt palette, spacing, radii.
- `apps/mobile/src/components/ui.tsx` — `Screen`, `Card`, `PrimaryButton`,
  `SecondaryButton`, `Field`.
- `apps/mobile/src/store/room.ts` — Zustand local room store (create/join/leave)
  used as a preview until the socket client is wired.
- `apps/mobile/src/app/_layout.tsx` — stack navigator + status bar + safe areas.
- `apps/mobile/src/app/index.tsx` — home screen (Create Room / Join with PIN),
  "no real-money gambling" footer.
- `apps/mobile/src/app/create.tsx` — host setup (name, stack, big blind, max
  players).
- `apps/mobile/src/app/join.tsx` — 6-digit PIN + name entry.
- `apps/mobile/src/app/lobby/[pin].tsx` — PIN display, share sheet, player list,
  host/you badges, blinds summary.

### Notes

- Lobby is a **local preview**; the "Start game" button is intentionally disabled.
- Networking (`socket.io-client` → server) and the actual table/gameplay are the
  next milestone.

---

## 2026-12-06 — Phase 6: Live networking (mobile ⇄ server)

The mobile app now talks to the authoritative server over Socket.IO. Rooms,
chat, kicks, and game start are real; the local mock is gone.

### Added

- `apps/mobile/src/lib/socket.ts` — single `io()` client. Resolves the server URL
  from `EXPO_PUBLIC_SERVER_URL`, else the Expo dev host (`hostUri`) on port 3001,
  else `http://localhost:3001`.
- `apps/mobile/src/lib/room-sync.ts` — `startRoomSync()` connects the socket and
  fans `server_event` payloads into the store; `_layout.tsx` calls it on mount.
- `socket.io-client` installed with `npx expo install` (SDK-compatible version).

### Changed

- `apps/mobile/src/store/room.ts` — replaced the local mock with a server-backed
  Zustand store: `createRoom`/`joinRoom` return promises resolved by the next
  `room_state`; tracks `selfId`, connection status, chat, and server errors.
- `apps/mobile/src/app/create.tsx` / `join.tsx` — await the socket round-trip and
  surface server errors.
- `apps/mobile/src/app/lobby/[pin].tsx` — live player list, host kick with
  confirmation, chat send/receive, start game, connection banner, kicked state.
- `apps/mobile/src/app/index.tsx` — connection banner on home.
- `package.json` (root) — `overrides` pinning `ws@^8.23.1` (transitive via
  `engine.io-client`/`socket.io`) and `@expo/fingerprint`'s `minimatch@^11.0.10`;
  `npm audit` now reports 0 vulnerabilities.

### Verification

- Two-client E2E script against a live server on port 3101: create → join →
  chat → kick → start all passed (`E2E OK`).
- `npm run typecheck`, `npm run lint`, `npm test` (10/10), `expo-doctor` 20/20,
  Android export (3.6 MB HBC), `npm audit` 0 vulnerabilities.

### Notes

- Start game currently flips `status` to `in_game` and broadcasts it; no cards
  are dealt and there is no table screen yet.
- Reconnect tokens, chat moderation/rate limits, and persistence are still open.

---

## 2026-12-06 — Phase 7: Playable Hold'em table

Server-authoritative No-Limit Texas Hold'em is now playable end to end:
dealing, blinds, betting rounds, all-ins, side pots, showdown, turn timers,
button rotation, reconnect, and a mobile table screen.

### Added

- `packages/engine/src/table.ts` — pure hand state machine: `createHand`,
  `applyAction`, `foldPlayer`, `getLegalActions`, `nextDealerSeat`, side-pot
  construction, showdown evaluation, odd-chip distribution, chip conservation.
- `packages/engine/src/table.test.ts` — blinds/positions, min-raise, fold win,
  full hand, side pots, uncalled bet, and out-of-turn fold (19 tests total).
- `apps/mobile/src/app/table/[pin].tsx` — board, pot, seats, hole cards (own
  cards only; opponents revealed at showdown), turn timer, fold/check/call/
  raise/all-in bar, raise modal with min/half-pot/pot/all-in presets, result
  panel, chat modal, host restart, and leave.
- Protocol: `TableState`, `player_action`, `restart_game`, `resume_session`,
  and `sessionToken` on `room_state`.

### Changed

- `apps/server/src/index.ts` — runs authoritative hands with CSPRNG shuffles;
  deals only the viewer's hole cards; schedules per-turn timers with auto
  check/fold; rotates the button and auto-starts the next hand after 6s; host
  restart resets stacks; leave mid-hand folds and removes after the hand;
  disconnect keeps the seat and resume reattaches it; kick is lobby-only.
- `apps/mobile/src/store/room.ts` — holds `table`, `sessionToken`, and actions
  (`playerAction`, `restartGame`, `resumeSession`); applies `table_state`.
- `apps/mobile/src/lib/room-sync.ts` — resumes the seat on socket reconnect.
- `apps/mobile/src/app/lobby/[pin].tsx` — navigates to the table when the game
  starts.

### Verification

- Two-client gameplay E2E on port 3102: preflop → flop → turn → river →
  showdown, personalized hole cards, reconnect via `resume_session`, and host
  restart all passed.
- `npm run typecheck`, `npm run lint`, `npm test` (19/19), `expo-doctor` 20/20,
  Android export (3.7 MB HBC), `npm audit` 0 vulnerabilities.

### Notes

- Reconnect tokens live in memory, so a full app restart loses the seat.
- Busted players sit out; the host can restart to reset stacks. No rebuy flow yet.
- Pause/resume, host-transfer UI, blind escalation, and mucking rules are open.

---

## 2026-12-06 — Phase 8: Rebuys + persistent sessions

Busted players can now buy back in, and seats survive app restarts.

### Added

- Protocol `rebuy` event (`RebuySchema`).
- Server `handleRebuy`: requires `in_game`, `allowRebuys`, a zero stack, and no
  live hand; resets the stack to `startingStack`, updates table state, and
  schedules the next hand when the table was waiting.
- `scheduleNextHand` helper shared by `finishHand` and rebuy.
- Mobile rebuy bar on the table when the player has no chips; disabled-state copy
  when rebuys are off.
- Create-room "Allow rebuys" switch (default on).
- `apps/mobile/src/lib/session.ts` using `expo-secure-store`
  (`loadSessionToken`, `saveSessionToken`, `clearSessionToken`).
- Session hydration in `room-sync.ts` before socket connect; home auto-routes to
  the lobby or table from persisted room state.
- Token save on `room_state`; clear on leave, kick, and `session_not_found`.

### Changed

- Store has `rebuy` and `setSessionToken`; `sessionToken` is persisted; kicked
  and session-expired states clear room state.
- Table screen shows a session-expired state.

### Verification

- Rebuy E2E on port 3103: create/join/start, all-in bust, `rebuy` restored the
  stack to 100, and `not_busted` rejected a rebuy while holding chips.
- `npm run typecheck`, `npm run lint`, `npm test` (19/19), `expo-doctor` 20/20,
  Android export (3.7 MB HBC), `npm audit` 0 vulnerabilities.
- Session persistence is typechecked and bundled; a physical app-restart check
  still needs a device/emulator run.

### Notes

- Rebuys are unlimited per player and use the table's starting stack; add caps
  and cooldowns later.
- Persisted tokens are device-local; a server restart still invalidates all
  rooms and tokens.

---

## 2026-12-07 — Phase 9: Swappable UI system + browser QA

Rebuilt the mobile screens around shared design tokens and reusable primitives,
then exercised the complete multiplayer flow in Chromium and fixed the runtime,
responsive, and accessibility issues found.

### Added

- Expanded `apps/mobile/src/theme.ts` with shared color, spacing, radius,
  typography, shadow, and layout tokens.
- Replaced the single `components/ui.tsx` file with primitives under
  `components/ui/`: buttons, cards, fields, screens, sheets, badges, avatars,
  stats, empty states, and connection indicators.
- Added `components/game/PlayingCard.tsx` and `PlayerSeat.tsx`.
- Added `lib/confirm.ts` for cross-platform confirmations and a web-only session
  storage fallback in `lib/session.ts`.
- Added `QA.md` with browser coverage, resolved issues, verification results, and
  remaining native-testing limitations.

### Changed

- Redesigned home, create, join, lobby, and table screens using the shared
  primitives; raise and chat use reusable bottom sheets.
- Added accessible input labels, removed horizontal overflow, unmounted hidden
  sheets, and aligned Expo Router's navigation theme with the dark app palette.
- Added safe share fallbacks, inline raise validation, readable disabled states,
  and accurate rebuy/waiting copy.
- Installed local design/release/QA skills under `.opencode/skills/` and used the
  design QA source and rendered audits during verification.

### Verification

- Two-client browser E2E: create → join → lobby chat → start → table chat →
  raise validation → full hand/showdown → reload/session resume, with no console
  or page errors.
- Rebuy browser E2E: all-in bust → rebuy → stack restored to 100.
- Host kick, table leave, lobby leave, and unsupported web share behavior passed.
- Design QA source lint: CLEAN (24 files). Rendered home/create/join audits:
  CLEAN at tested mobile widths.
- `npm run typecheck`, `npm run lint`, `npm test` (19/19), `expo-doctor` 20/20,
  Android export (3.7 MB HBC), and `npm audit` (0 vulnerabilities) all passed.
- Native app-restart persistence still needs a physical device/emulator run.

---

## 2026-12-07 — Phase 10: Candlelit gothic theme

Reskinned the app from casino green to a reference-inspired gothic style while
preserving the screen layouts, component APIs, and multiplayer behavior.

### Added

- Cinzel display and EB Garamond body fonts, loaded with `expo-font` and splash
  coordination. Individual font-module imports bundle only the six used faces.
- Cropped/optimized A♠ and K♥ preview artwork under `assets/cards/`; live hands
  continue using the shared programmatic `PlayingCard` component.
- Geometric brass ornaments for the home preview and oxblood table felt.

### Changed

- Reworked theme tokens around charcoal walnut, oxblood velvet, antique brass,
  warm ivory, and parchment cards; reduced corner radii for a carved-frame look.
- Restyled shared buttons, cards, fields, sheets, badges, avatars, brand marks,
  player seats, and playing cards with the new palette and typography.
- Updated home, create, join, lobby, and table screens to use the gothic system.
- Replaced decorative spade text with non-text ornaments and increased disabled
  button opacity to preserve accessibility contrast.

### Verification

- Full two-client browser E2E passed with the gothic UI: create/join/chat/start,
  raise validation, showdown, and reload/session resume, with no browser errors.
- All-in bust/rebuy UI E2E passed.
- Design QA source lint CLEAN; rendered home/create/join audits CLEAN at tested
  mobile widths.
- `npm run typecheck`, `npm run lint`, `npm test` (19/19), `expo-doctor` 20/20,
  Android export (3.7 MB HBC), and `npm audit` (0 vulnerabilities) all passed.

---

## 2026-12-08 — Phase 11: Landscape gothic table

Rebuilt the game screen as a full-screen landscape table inspired by the
supplied render, while keeping every non-table screen portrait and preserving
the existing multiplayer flows.

### Added

- `assets/table/table.jpg` — the supplied table render keyed off its studio
  backdrop, composited over a blurred/darkened version of the same scene with a
  contact shadow and warm haze.
- `assets/table/card-back.png` — a card back built from the table's central
  brass medallion on a near-black field.
- `components/game/TableStage.tsx` — landscape stage, elliptical seat rim,
  community/hero cards, pot, chip stacks, and candle glows.
- `components/game/SeatPlaque.tsx` — accessible player plaques with avatar,
  stack, bet, action, turn timer, dealer badge, and a dense hero variant.
- `components/game/ChipStack.tsx` and `components/game/CandleGlow.tsx`.
- Per-screen `orientation: 'landscape'` for the table route and
  `ios.requireFullScreen` for iPad rotation.

### Changed

- `PlayingCard` now renders gothic faces in code and gains `xxs`/`xs` sizes for
  crowded tables; the face-down state uses the medallion card back.
- Rebuilt `app/table/[pin].tsx` around the landscape stage: floating header,
  seats, pot, turn glow, action bar, result overlay, rebuy prompt, raise/chat
  sheets, and a right-side seats panel.
- The home preview now uses the table render and programmatic cards instead of
  the old cropped card images.
- Added compact table, sheet, and panel geometry for 320 px-tall landscape
  viewports; the hero plaque is dense and sits above the hero cards.

### Verification

- Playwright renders at 844×390, 568×320, and 932×430: heads-up preflop/turn,
  showdown, nine-seat preflop/flop, seats/chat/raise panels, and rebuy.
- Two-client E2E still passes: create/join/chat/start, raise, showdown, web
  reload/session resume, leave, and host kick.
- Rebuy E2E still passes: all-in bust → rebuy restores the starting stack.
- `npm run typecheck`, `npm run lint`, `npm test` (19/19), `expo-doctor` 20/20,
  Android export (3.8 MB HBC), and `npm audit` (0 vulnerabilities) all pass.
- Native landscape orientation, safe areas, and sound still need a physical
  device/emulator pass.

---

## 2026-12-09 — Phase 12: Play Store release preparation

Prepared the repository for an Android production build and a Play Console
submission without changing gameplay.

### Added

- Root `Dockerfile` and `.dockerignore` for the Fastify/Socket.IO server, with a
  Node 22 runtime, non-root user, health check, and production environment.
- `RELEASE.md` — deployment, signing, Play Console declarations, UGC, testing,
  and rollout checklist.
- `docs/deployment.md`, `docs/privacy-policy.md`, `docs/terms-of-service.md`,
  and `docs/play-store-listing.md` — host-specific deployment steps, policy
  drafts, listing copy, Data safety answers, and reviewer instructions.
- `apps/mobile/.env.example` documenting `EXPO_PUBLIC_SERVER_URL`.
- `eas.json` environments for preview/production and an internal-track submit
  profile.
- Server rate limiting: fixed-window limits for room creation and failed joins,
  with unit tests.
- `allowScripts` for `esbuild` so local npm installs keep working with the
  script-approval policy.

### Changed

- App version is `1.0.0`, system UI is dark-only, and the adaptive-icon
  background uses the gothic near-black instead of pale blue.
- Production clients now require `EXPO_PUBLIC_SERVER_URL`; missing or non-HTTPS
  values fail fast instead of falling back to localhost.
- The server reflects configured `CORS_ORIGIN` values and closes cleanly on
  `SIGINT`/`SIGTERM`.
- The root `npm test` script runs every workspace test suite instead of only the
  engine.
- Updated Expo SDK 58 patch dependencies, React Native 0.88.2, and
  `react-native-screens` 4.31.

### Verification

- `npm run typecheck`, `npm run lint`, `npm test` (28/28: 19 engine + 9 server),
  and `expo-doctor` (20/20) pass.
- Android export succeeds with a 3.8 MB HBC bundle.
- Docker image builds and `GET /health` returns 200.
- Live socket check: 20 rooms allowed then `rate_limited`; 10 wrong PINs then
  `rate_limited`.
- Remaining before launch: EAS project link, deployed HTTPS server, Play Console
  account, hosted privacy/terms pages, UGC decision, and a signed-device test.

---

## 2026-12-09 — Phase 13: UGC-safe v1

Chose the lowest-risk Play policy path for the first release: free-text chat is
disabled, display names stay, and players can report names.

### Changed

- Removed chat end to end: shared `chat_send`/`chat_message` events, the server
  handler, store state, lobby card, and table chat sheet. The table header no
  longer has a Chat action.
- Added a server-side display-name policy: Unicode letters/numbers plus simple
  punctuation, reserved-name rejection, and a blocked-term filter that normalises
  case, spacing, and common leetspeak.
- Added an in-app **Report** action in the lobby and in the table seats panel.
  The server validates the target, rate-limits reports, logs the room/reporter/
  target/reason, and acknowledges the reporter.
- Added an 18+/Terms/Privacy consent checkbox to create and join. Acceptance is
  persisted in SecureStore (localStorage on web) and create/join stay disabled
  until it is checked. Legal URLs come from `EXPO_PUBLIC_TERMS_URL` and
  `EXPO_PUBLIC_PRIVACY_URL`.
- Reworked the 320 px lobby player row so stack, Remove, and Report sit in a
  right-hand action column instead of wrapping the status line.
- Added `docs/privacy-policy.md`, `docs/terms-of-service.md`,
  `docs/play-store-listing.md`, and `docs/deployment.md`.

### Verification

- `npm run typecheck`, `npm run lint`, and `npm test` (30/30: 19 engine + 11
  server) pass.
- Two-client Playwright run: consent gate enables create/join, the lobby has no
  chat card, the report action receives the server acknowledgement, and the
  landscape table has no Chat action.
- 320 px lobby and 844×390 table/seats screenshots checked; no console errors.
- Remaining: host the legal pages, set the legal URLs in EAS, and complete the
  signed-device pass.

---

## Verification snapshot

| Check | Result |
|---|---|
| `npm test` (engine + server) | 30/30 passing |
| `npm run typecheck` (all workspaces) | passing |
| `npm run lint` (mobile) | passing |
| `npx expo-doctor` (mobile) | 20/20 checks passing |
| `npx expo export --platform android` | bundle succeeded (3.8 MB HBC) |
| Server `GET /health` | 200 OK |
| Two-client socket E2E | create/join/report/kick/start passing |
| Two-client gameplay E2E | streets/showdown/reconnect/restart passing |
| Two-client rebuy E2E | bust → rebuy → stack restored, `not_busted` rejected |
| Redesigned UI browser E2E | lobby/table/report/raise/showdown/rebuy passing |
| Gothic theme browser E2E | gameplay/showdown/session resume passing; no browser errors |
| Landscape table renders | 844×390, 568×320, 932×430 passing |
| Nine-seat landscape render | preflop and flop at all three sizes passing |
| Layout panels | seats/raise/result/rebuy at 844×390 and 568×320 passing |
| Session persistence | web reload resume passing; native restart check pending |
| Design QA source + rendered audits | CLEAN at tested mobile widths |
| `npm audit` | 0 vulnerabilities |

---

## Known limitations / next up

- Reconnect survives app restarts via `expo-secure-store`; tokens are still
  in-memory on the server, so a server restart invalidates seats.
- Rebuys are implemented with a per-table toggle; there is no rebuy cap,
  cooldown, or auto-rebuy.
- Pause/resume, host-transfer UI, blind escalation, mucking, and run-it-twice
  are not built.
- Free-text chat is disabled in v1. Persistent user blocking and chat
  moderation are future work; name reports are logged for review.
- No persistence: rooms live in server memory; Postgres (history) and Redis
  (live rooms/presence) are future work.
- No auth yet; session tokens are ephemeral and not tied to an account/device.
- Dev machine runs Node 26; use **Node 22 LTS** for EAS builds to match Expo's
  supported runtime.

---

## File map (Phase 12)

```
Dockerfile, .dockerignore, RELEASE.md, docs/
apps/
├─ mobile/
│  ├─ app.json, eas.json, .env.example, eslint.config.js, tsconfig.json
│  ├─ assets/cards/ (retained reference crops)
│  ├─ assets/table/ (table.jpg, card-back.png)
│  └─ src/
│     ├─ app/_layout.tsx, index.tsx, create.tsx, join.tsx,
│     │  lobby/[pin].tsx, table/[pin].tsx
│     ├─ components/ui/ (shared primitives)
│     ├─ components/game/ (TableStage, SeatPlaque, PlayingCard,
│     │  ChipStack, PlayerSeat)
│     ├─ lib/socket.ts, lib/room-sync.ts, lib/session.ts, lib/confirm.ts,
│     │  lib/consent.ts, lib/legal.ts
│     ├─ store/room.ts
│     └─ theme.ts
└─ server/
   ├─ package.json, tsconfig.json
   └─ src/index.ts (rooms + authoritative hands),
      src/rate-limit.ts, src/moderation.ts (+ tests)
packages/
├─ engine/
│  ├─ package.json, tsconfig.json
│  └─ src/card.ts, hand.ts, table.ts, index.ts,
│     card.test.ts, hand.test.ts, table.test.ts
└─ protocol/
   ├─ package.json, tsconfig.json
   └─ src/index.ts
```
