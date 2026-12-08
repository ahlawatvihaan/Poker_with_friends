# Poker With Friends — QA Report

Last verified: **2026-12-08**

## Scope

Tested the redesigned Expo app through Expo web with Playwright Chromium at
390×844 and 320×700 for portrait screens, and at 844×390, 568×320, and 932×430
for the landscape table. Multiplayer checks used two isolated browser contexts
against the real Fastify/Socket.IO server on port 3001; the crowded-table pass
used nine clients.

Android and iOS runtimes were not available in this environment, so native
orientation, safe areas, and sound still need a device/emulator pass.

## Verified flows

- Home → create table → share/join PIN → two-player lobby.
- Lobby chat, host kick confirmation, and removed-player state.
- Host start → table → check/call through showdown.
- Table chat in both clients, raise sheet, presets, and invalid-raise validation.
- Bust → rebuy prompt → starting stack restored.
- Leave table confirmation and lobby leave.
- Web session persistence: reload while seated restored the same table.
- Share PIN does not crash when browser sharing/clipboard access is unavailable.
- Landscape table at 844×390, 568×320, and 932×430 with heads-up and nine
  seats, flop cards, pot/chip stacks, dealer badge, and turn glow.
- Landscape seats panel, chat sheet, and raise sheet at 844×390 and 568×320.
- Showdown result overlay and rebuy prompt at both landscape widths.
- Nine-seat room with eight guests: plaque spacing, card placement, and the
  dense hero plaque were checked at all three landscape sizes.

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
| The supplied table render left a pale studio floor/shadow around the felt after the first background key. | Rebuilt the table asset: the large neutral backdrop component is removed before compositing, so the table sits on the dark blurred scene with no white wedges. |
| The hero plaque was clipped by the action bar in landscape. | Added a dense one-line hero plaque and moved the hero block above the cards; it now clears the bar at 844×390, 568×320, and 932×430. |
| Nine seats crowded the top row at 568 px wide. | Added compact card/table modes, a wider 300° seat spread, clamped plaque positions, and smaller opponent backs; nine-seat flop and preflop layouts remain readable. |
| Landscape raise/chat/details panels were too tall at 320 px. | Added compact sheet and panel geometry while keeping the existing portrait sheets unchanged. |
| The home preview still used the old cropped card images. | The preview now uses the new table render with programmatic cards and the medallion card back. |

## Final verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passing across all workspaces |
| `npm run lint` | Passing |
| `npm test` | 19/19 engine tests passing |
| `npx expo-doctor` | 20/20 checks passing |
| `npx expo export --platform android` | Passing; 3.8 MB Android HBC bundle |
| `npm audit --audit-level=low` | 0 vulnerabilities |
| Design QA source finish lint | CLEAN; 24 files, no findings |
| Rendered design QA | CLEAN on home, create, and join at tested mobile widths |
| Two-client gameplay E2E | Passing through showdown with no browser errors |
| Rebuy UI E2E | Passing; busted guest restored to 100 chips |
| Session resume E2E | Passing on web reload |
| Landscape table renders | 844×390, 568×320, 932×430 |
| Nine-seat landscape render | Preflop and flop at all three sizes |
| Landscape sheets/panels | Seats, chat, raise, result, rebuy at 844×390 and 568×320 |

## Gothic reskin verification

- Replaced the felt-green theme with charcoal walnut, oxblood velvet, antique
  brass, and parchment card tokens across all shared components and screens.
- Added Cinzel display typography and EB Garamond body typography through
  `expo-font`; individual imports limit the Android export to the six used faces.
- Cropped A♠/K♥ preview artwork remains under `assets/cards/`; the home preview
  now uses the supplied table render plus programmatic cards and the medallion
  card back, and live hands remain programmatic.
- Replaced decorative text sigils with geometric ornaments so decorative content
  stays out of accessibility contrast checks.
- Increased disabled-button contrast for the new gold palette.
- Rendered design QA is CLEAN for home (320 px), create (390 px), and join
  (320 px); source finish lint remains CLEAN.
- Two-client gameplay/showdown/session resume and the all-in bust/rebuy flow pass
  with the gothic UI and no browser errors.
- Android export passes with the gothic assets and a 3.8 MB HBC bundle.

## Landscape table verification

- The table route now declares `orientation: 'landscape'`; every other route
  remains portrait, and `ios.requireFullScreen` is enabled for iPad rotation.
- The table is a full-screen landscape stage: a blurred, darkened table cover
  fills the viewport, with the 16:9 table render contained and floating header,
  seats, pot, cards, and action bar over it.
- Table art uses `assets/table/table.jpg`; the card back uses the table's central
  brass medallion on a near-black field. Cards are rendered in code with a
  top-left index, large bottom-right rank, ivory/oxblood ink, and a gothic back.
- Seat plaques sit on an elliptical rim with a 300° spread when the table is
  crowded, clamped to the table bounds; the hero uses a dense one-line plaque
  above its hole cards.
- Compact mode activates below 380 px height: the board uses `xs` cards,
  opponent backs use `xxs`, the hero cards use `sm`, and the table geometry
  tightens. The action bar, sheets, and details panel have compact variants.
- Seats opens a right-side panel with full player details, stacks, bets, hole
  cards, result, and leave; chat and raise use sheets, and the result overlay is
  centered over the table.
- Verified heads-up preflop/turn/showdown, the nine-seat preflop and flop, the
  seats/chat/raise panels, and the rebuy prompt at 844×390, 568×320, and
  932×430 with no clipped hero plaque or clipped action controls.
- Candle flicker uses an animated warm glow with a Reduce Motion fallback; the
  table remains usable if the animation is disabled.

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
