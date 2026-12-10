# Poker With Friends — Play Store Release Plan

Last updated: **2026-12-09**

Play-money only. No real-money gambling, no cash-out, no prizes of monetary
value. Chips have no monetary value.

## Current status

- Expo SDK 58 / React Native 0.88.2 / Expo Router.
- Android package: `com.pokerwithfriends.app`.
- Version: `1.0.0`; `versionCode` is incremented by EAS (`autoIncrement`).
- Production AAB profile and internal-track submit profile are configured.
- `EXPO_PUBLIC_SERVER_URL` is required for production builds and must use HTTPS.
- Server has a Dockerfile, health check, CORS allowlist, graceful shutdown, and
  in-memory limits for room creation, failed joins, and reports.
- Checks: typecheck, lint, 30/30 tests (19 engine + 11 server), Expo Doctor 20/20,
  Android export (3.8 MB HBC), `npm audit` 0 vulnerabilities, Docker image
  health 200.

## Release docs

- `docs/deployment.md` — single-instance Docker/Fly/Render deployment, TLS,
  WebSockets, and the Redis scaling path.
- `docs/privacy-policy.md` — draft policy matching the current data model.
- `docs/terms-of-service.md` — draft terms for a play-money multiplayer game.
- `docs/play-store-listing.md` — listing copy, graphic sizes, Data safety and
  content-rating answers, and reviewer instructions.

## Blockers and decisions

These need an owner decision or external account before launch:

1. **Deploy the game server** and set its public HTTPS URL.
2. **EAS project link**: run `eas init` while logged into the Expo account.
3. **Google Play Console account**: personal or organization.
4. **Legal URLs**: host the privacy policy and terms, then set
   `EXPO_PUBLIC_PRIVACY_URL` and `EXPO_PUBLIC_TERMS_URL` in the EAS environment.
5. **Privacy policy and terms** hosted at public URLs. Drafts are in
   `docs/privacy-policy.md` and `docs/terms-of-service.md`; replace the
   placeholders and host them.
6. **Real Android device** for signed-release testing.
7. **Physical device / tablet test** for landscape and safe areas.

## 1. Backend deployment

The server is a single Fastify/Socket.IO instance with in-memory rooms. A single
always-on instance is enough for a small v1, but a restart ends active games.
Add Redis before running more than one instance.

Build and run the container from the repository root:

```bash
docker build -t poker-with-friends-server .
docker run --rm -p 3001:3001 \
  -e NODE_ENV=production \
  -e CORS_ORIGIN=https://your-web-build.example.com \
  poker-with-friends-server
```

Server environment variables:

| Variable | Purpose |
|---|---|
| `PORT` | Listen port (default `3001`). |
| `HOST` | Bind host (default `0.0.0.0`). |
| `CORS_ORIGIN` | Comma-separated browser origins. Empty blocks cross-origin browsers in production; native sockets are unaffected. |
| `NODE_ENV` | Set to `production`. |

Production requirements:

- HTTPS/WSS with a valid certificate.
- Health check: `GET /health`.
- Node 22 LTS in the container/platform.
- Rate limits on room creation, join attempts, and reports (implemented in
  memory for one instance; move to Redis when scaling out).
- PIN brute-force protection.
- Structured logs and crash/error visibility.
- Graceful shutdown (already implemented via `SIGINT`/`SIGTERM`).
- Redis for rooms/sessions before scaling beyond one instance.

## 2. Build and submit the Android app

Set the production server URL in the EAS production environment (Expo dashboard
or `eas env:create`) and locally for verification:

```bash
cd apps/mobile
export EXPO_PUBLIC_SERVER_URL=https://poker-api.example.com
export EXPO_PUBLIC_TERMS_URL=https://example.com/terms
export EXPO_PUBLIC_PRIVACY_URL=https://example.com/privacy
npx expo-doctor
npx expo export --platform android
```

Link the project once:

```bash
npx eas-cli@latest login
npx eas-cli@latest init
```

Build and submit:

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest submit --platform android --profile production
```

`eas.json` sends the first submission to the **internal** track. Change the
track only when the closed/production rollout is intentional.

Release requirements:

- Target Android 16 / API 36 (required for new apps since 2026-08-31). The
  installed React Native 0.88.2 manifest declares `targetSdkVersion="36"` and
  `expo-modules-core` defaults to 36; confirm it again in the uploaded AAB.
- 16 KB page-size compatibility (check the Play Console bundle warning).
- Signed AAB, Play App Signing enabled.
- Version code increments on every upload.
- App icon and adaptive icon use the gothic dark palette.
- No unnecessary permissions.

## 3. Play Console setup

- Create the developer account ($25 one-time) and complete identity verification.
- Personal accounts created after 2023-11-13 need **12 testers opted in
  continuously for 14 days** in a closed test before applying for production.
- Organization accounts need D-U-N-S verification and are outside that tester
  gate.
- Create the app, then complete:
  - Store listing: 512×512 icon, 1024×500 feature graphic, phone/tablet
    screenshots, short and full description.
  - Privacy policy URL and terms URL.
  - Data safety form.
  - Content rating questionnaire: declare **simulated gambling**.
  - Target audience: 18+ is the safest choice for a poker game.
  - Ads: none.
  - No real-money gambling, cash-out, or prizes of value.
- Put this on the listing and in the app:

  > Play money only. No real-money gambling, purchases, or cash prizes. Chips
  > have no monetary value.

Data safety notes:

- Display name is collected and visible to other players.
- Free-text chat is disabled in v1. Do not declare Messages.
- Reports (reporter, target, room PIN, reason) are stored in server logs.
- Session tokens are stored in SecureStore.
- Data is transmitted over HTTPS/WSS.
- No sale or sharing with third parties.
- Add diagnostics only if crash reporting/analytics is added later.

## 4. User-generated content (display names)

Free-text chat is disabled for v1. Display names are still user-generated
content, so the first release includes:

- A consent checkbox on create/join: 18+ and acceptance of the Terms and Privacy
  Policy. Acceptance is stored in SecureStore (localStorage on web).
- A server-side name policy: allowed characters, reserved-name rejection, and a
  blocked-term filter that normalises case, spacing, and common leetspeak.
- An in-app **Report** action on other players in the lobby and in the table's
  seats panel. Reports are logged with the room PIN, reporter, target, and reason.
- Host removal and voluntary leaving as the immediate block controls. Because
  there are no accounts, per-user block lists do not persist across rooms yet.

Google Play also expects timely action on reports. For v1, watch the server logs
or add an alert on `"player report"` entries. If free-text chat returns, add
persistent blocking and real-time content moderation before shipping it.

## 5. Testing before production

- Install the signed AAB from the internal track on a physical Android phone.
- Two-device multiplayer: create, join, start, check/call/bet/raise/all-in,
  showdown, rebuy, kick, leave, reconnect/session resume.
- Landscape table at 844×390, 568×320, and 932×430.
- Android versions: at least 10, 13, 15, 16.
- Network transition (Wi-Fi ↔ mobile data), server restart, background/resume.
- Back button, predictive back, notch/cutout, safe areas.
- Tablet/portrait behavior: Android 16 may ignore orientation locks on large
  displays; provide a rotate prompt or adaptive layout.
- TalkBack and large-font pass.
- Play pre-launch report.
- Watch Android vitals after rollout.

## 6. Launch sequence

1. Deploy server and verify HTTPS/WSS.
2. Build signed AAB and install from internal testing.
3. Fix release-only issues.
4. Closed testing with 12+ testers for 14 continuous days (personal account).
5. Apply for production access; Google review usually takes about 7 days or less.
6. Staged rollout: 10% → 50% → 100%, monitoring crashes/ANRs/reviews.

Expected timeline: about 2–4 weeks for an organization account; about 5–6 weeks
for a new personal account because of the closed-test gate.

## Remaining repo gaps

- No EAS project ID yet (`eas init`).
- No production server deployed.
- No privacy policy or terms pages.
- No persistent user block list; host removal and leaving are the v1 controls.
- Native release build has not been installed from Play on a device.
- Tablet/portrait behavior under Android 16 large-screen rules is untested.
