# Poker With Friends — QA Report

Last verified: **2026-12-07**

## Scope

Tested the redesigned Expo app through Expo web with Playwright Chromium at
390×844 and 320×700. Multiplayer checks used two isolated browser contexts
against the real Fastify/Socket.IO server on port 3001.

Android and iOS runtimes were not available in this environment, so native
behavior still needs a device/emulator pass.

## Verified flows

- Home → create table → share/join PIN → two-player lobby.
- Lobby chat, host kick confirmation, and removed-player state.
- Host start → table → check/call through showdown.
- Table chat in both clients, raise sheet, presets, and invalid-raise validation.
- Bust → rebuy prompt → starting stack restored.
- Leave table confirmation and lobby leave.
- Web session persistence: reload while seated restored the same table.
- Share PIN does not crash when browser sharing/clipboard access is unavailable.

No browser console errors or uncaught page errors remained in the final
multiplayer run.

## Problems found and fixed

| Problem | Resolution |
|---|---|
| Form labels were not exposed as accessible input names. | `Field` now defaults `accessibilityLabel` to its visible label. |
| Decorative home-screen glows caused 80 px of horizontal overflow. | The shared `Screen` now clips overflow; 320 px and 390 px reflow audits pass. |
| `Share.share()` crashed Expo web with an unsupported-browser error overlay. | Sharing is now awaited and caught, with clipboard/manual-copy fallback feedback. |
| Confirmation alerts did nothing on web, blocking table leave and host kick. | Added `confirmAction()` with a web `window.confirm` fallback and native alerts on mobile. |
| Hidden sheets left duplicate close controls in the web accessibility tree. | Closed sheets now unmount; the backdrop has a distinct “Dismiss dialog” label. |
| Browser sessions were lost on reload because SecureStore is unavailable on web. | Added a web-only `localStorage` fallback; native builds still use SecureStore. |
| Default light navigation colors produced a header contrast failure. | Added an Expo Router dark `ThemeProvider` aligned with the app tokens. |
| Disabled primary-button text was too dim to read clearly. | Increased disabled opacity enough to pass the rendered contrast audit. |
| Invalid raises relied on a native-only alert. | Validation is now inline in the raise sheet and clears when the amount changes. |
| Busted players were told the next deal was imminent and guests were told to restart. | Waiting copy now reflects chip readiness and host-only restart permissions. |

## Final verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passing across all workspaces |
| `npm run lint` | Passing |
| `npm test` | 19/19 engine tests passing |
| `npx expo-doctor` | 20/20 checks passing |
| `npx expo export --platform android` | Passing; 3.7 MB Android HBC bundle |
| `npm audit --audit-level=low` | 0 vulnerabilities |
| Design QA source finish lint | CLEAN; 24 files, no findings |
| Rendered design QA | CLEAN on home, create, and join at tested mobile widths |
| Two-client gameplay E2E | Passing through showdown with no browser errors |
| Rebuy UI E2E | Passing; busted guest restored to 100 chips |
| Session resume E2E | Passing on web reload |

## Gothic reskin verification

- Replaced the felt-green theme with charcoal walnut, oxblood velvet, antique
  brass, and parchment card tokens across all shared components and screens.
- Added Cinzel display typography and EB Garamond body typography through
  `expo-font`; individual imports limit the Android export to the six used faces.
- Cropped and optimized the supplied A♠/K♥ artwork for the home preview
  (approximately 43 KB and 55 KB); gameplay cards remain consistent and
  programmatic.
- Replaced decorative text sigils with geometric ornaments so decorative content
  stays out of accessibility contrast checks.
- Increased disabled-button contrast for the new gold palette.
- Rendered design QA is CLEAN for home (320 px), create (390 px), and join
  (320 px); source finish lint remains CLEAN.
- Two-client gameplay/showdown/session resume and the all-in bust/rebuy flow pass
  with the gothic UI and no browser errors.
- Android export passes with the gothic assets and a 3.7 MB HBC bundle.

## Remaining limitations

- Native SecureStore persistence, native share sheets, safe areas, and Android
  back behavior still require a physical device or emulator.
- Clipboard writes can be denied by browser permissions; the UI then asks the
  user to copy the visible PIN manually.
- Rooms and session tokens remain in server memory. Restarting the server clears
  all active rooms and sessions.
- Expo was run with `CI=1` for deterministic browser tests, so source changes
  required a dev-server restart during QA.

Screenshots from the browser pass are stored under `/tmp/pwf-shots/` on the test
machine.
