# Poker With Friends — App Outline & Requirements

A real-time, player-to-player poker app for Android. One player creates a private
room, shares a short **PIN code**, and friends join to play. This document covers
the essential scope, architecture, technical requirements, Play Store compliance,
and the problems and edge cases that must be handled.

> **Scope note:** This is a *social poker game* that uses **in-game (virtual) chips only**.
> No real money is ever required or used to play, there is no cash-out, and winnings have
> no real-world value — it is a game, **not real-money gambling**. Real money is only used
> for **optional cosmetic bundles** and the app may show **optional ads**; neither affects
> gameplay or odds. This distinction is critical for Play Store approval (see
> [Play Store Compliance](#7-play-store-compliance)).

---

## 1. Product Summary

| Item | Value |
|------|-------|
| Platform | Android (phone + tablet, portrait + landscape) |
| Distribution | Google Play Store (AAB, Play App Signing) |
| Game type | No-Limit Texas Hold'em (v1), more variants later |
| Currency | In-game chips only — no real money to play |
| Mode | Private rooms, host-created, PIN-join |
| Players per room | 2–9 (recommend cap 9 for Hold'em) |
| Network | Online, real-time |
| Accounts | Guest/device ID by default; optional Google Sign-In |
| Monetization | Optional ads (after a game / after a win) + cosmetic bundles (real money); no gameplay advantage |

### Core loop
1. Host creates a room → server returns a 6-digit PIN.
2. Host shares PIN out-of-band (text, WhatsApp, etc.).
3. Friends enter the PIN + display name → join the lobby.
4. Host configures chips/blinds and starts the game.
5. Players play hands; a persistent chat panel stays available.
6. Host can remove players, pause, end the game, or hand off hosting.

### Monetization model (planned, optional)
- **Ads**: optional rewarded/interstitial ads shown **after a game ends** and
  **after a player wins** (frequency-capped, never mid-hand, never blocks a turn).
- **Cosmetic bundles**: real-money bundles for in-game cosmetics (card backs,
  felts, avatars, emotes, themes) via Google Play Billing.
- **Never sold for real money**: chips that can be cashed out, better odds, or any
  gameplay advantage. Playing itself never requires payment — it is a game, not gambling.
- All IAP and ad behavior must follow Play billing, ads, and families policies
  (see [Play Store Compliance](#7-play-store-compliance)).

---

## 2. Roles & Permissions

- **Host** — creator of the room. Can remove players, lock/unlock the room,
  change settings before/during session (per policy), start/pause/end the game,
  transfer host, and manage rebuys.
- **Player** — joins, plays, chats, can sit out or leave voluntarily.
- **Spectator** (optional v1.1) — joins read-only.
- **System/Server** — authoritative dealer and state machine.

Host privileges must be enforced **server-side**, never only on the client.

---

## 3. Architecture

### Recommended: authoritative backend (not host-as-server)

The host device is **not** the game server. A backend owns the room and the game
state. The host is simply a privileged client. This avoids NAT/firewall,
battery/background-kill, and "host phone dies = game over" failures.

```
Android clients  <--WebSocket (TLS)-->  Game Server (rooms, game engine)
                        |                        |
                   REST (auth, profile)      Redis (room state, presence)
                        |                        |
                   Push (FCM)                Postgres (profiles, history)
```

### Why not peer-to-peer / host-as-server
- Mobile NAT traversal is unreliable; two phones on different carriers often cannot connect directly.
- Android may kill/freeze the host app in the background → game freezes for everyone.
- Host device would need to know all hole cards or run the deck → easy to cheat by modifying the host client.
- No protection against host rage-quitting or tampering.

### Client stack options
- **Kotlin + Jetpack Compose** (recommended native) with OkHttp/Scarlet WebSockets.
- Cross-platform alternative: Flutter or React Native if iOS is planned.
- Use `WorkManager` + FCM for reconnect nudges; keep the socket healthy in foreground.

### Backend stack options
- Go, Node.js (NestJS), or Elixir/Phoenix for WebSockets.
- Redis for fast room/game state and presence; Postgres for durable data.
- Stateless auth via short-lived JWT + refresh; per-session connection tokens.
- Horizontal scale: rooms pinned to a server node via consistent hashing, or use shared Redis pub/sub.

### Real-time protocol
- WebSocket, JSON (or MessagePack) messages with a monotonically increasing `seq`.
- Server sends **full state snapshot + deltas**; client reconciles on reconnect.
- Heartbeat/ping every ~10s; detect dead connections and trigger sit-out/auto-fold.
- All actions are idempotent and validated server-side (anti-replay with action IDs).

---

## 4. Functional Requirements (Essential)

### 4.1 Room & PIN System
- Host creates room → auto-generated **6-digit numeric PIN**, not currently in use.
- PIN must expire after inactivity (e.g., 30–60 min with no hand).
- PIN should be **rate-limited on join attempts** (e.g., 5 wrong tries/min/IP) to stop brute force.
- Room states: `LOBBY → IN_GAME → PAUSED → CLOSED`.
- Host can **lock** the room so no new joins mid-game.
- Room capacity enforced (2–9). Reject join when full/closed/locked.
- Optional password or invite link in addition to PIN (Phase 2).
- Reconnecting player reclaims their seat via a **reconnect token** tied to their session/device.

### 4.2 Join Flow
- Enter PIN + display name (2–20 chars, profanity-checked) + optional avatar/color.
- Guest session created on first launch (device-bound UUID, upgraded to Google account optionally).
- Handle: wrong PIN, room full, room closed, name collision, banned/kicked player trying to rejoin.

### 4.3 Host Controls
- Kick/remove a player (with optional reason); kicked player cannot rejoin that room.
- Lock/unlock room; start game; pause/resume; end game.
- Adjust settings pre-game: starting stack, blinds, blind escalation, turn timer, rebuys, auto-fold.
- Transfer host role (needed before host leaves).
- Remove all / close room.
- Manage rebuy requests (approve/deny or auto-approve).

### 4.4 Game Engine (No-Limit Texas Hold'em)
- Secure shuffle using a **CSPRNG** (`SecureRandom` / server-side CSPRNG).
  Consider provable fairness (commit–reveal or third-party RNG certification) for trust/localization.
- Correct betting: small/big blind, dealer button rotation, antes, min-raise rules,
  re-raises, all-in, **side pots**, split pots, odd-chip distribution.
- Street progression: pre-flop → flop → turn → river → showdown → pot award → next hand.
- Hand evaluator: standard 7-card best-5. Must be unit-tested extensively.
- Turn state machine with per-action timeout → auto check/fold.
- Showdown ordering, mucking, card exposure rules.
- Straddles/run-it-twice can be deferred to future features.
- Buy-in/rebuy logic and chip conservation (total chips must never vanish).
- Blind increase schedule (optional), and "break" handling.

### 4.5 Player State & Reconnection
- Seat persistence across disconnect; grace timer (e.g., 60–90s) before auto sit-out/fold.
- On reconnect, resync full table state + own hole cards; hide opponents' cards.
- Sit-out / sit-in, waiting-to-join-next-hand, auto-post blinds.
- If a player leaves permanently, their stack is returned/forfeited per room rules.

### 4.6 Chat (small in-game window)
- In-room **text chat overlay** available in lobby and during play.
- Message list with sender name/color/avatar, timestamps; auto-scroll.
- Quick-phrase buttons / emojis ("Nice hand", "Your turn", "GG") for fast play.
- Server-side **rate limiting** and **profanity/spam filter**.
- Mute a player locally; host can mute or remove; report message/player.
- Chat is **ephemeral** (not persisted long-term) to reduce privacy/legal burden.
- Basic content moderation required for Play Store user-generated content policy.
- Optional: turn on/off chat, host setting to disable chat.

### 4.7 Security & Fairness
- Server is authoritative; clients never receive other players' hole cards.
- Authenticate every socket message; validate it's the actor's turn and action is legal.
- Anti-cheat: detect collusion, multi-accounting, impossible win rates; server-side audit logs.
- TLS everywhere; secrets never in the APK; certificate pinning optional.
- Rate limiting / abuse protection on join, whisper, and action endpoints.
- No client-trusted chip balances or card knowledge.

---

## 5. Screens / UI Outline

1. **Splash / Onboarding** — guest setup or Google sign-in, terms + privacy consent.
2. **Home** — Create Room / Join with PIN / (later: Public Lobbies, Play vs Bot).
3. **Create Room** — settings (stack, blinds, timer, rebuys), then lobby.
4. **Join Room** — PIN entry keypad + display name.
5. **Lobby** — player list, host controls, PIN share sheet, chat panel, ready/start.
6. **Table** — seats, stacks, community cards, pot, action bar (fold/check/call/raise),
   turn timer ring, chat overlay toggle, settings/leave menu.
7. **Showdown / Hand Result** — winner highlight, pot split animation, hand strength.
8. **Profile / Stats** — name, avatar, session history (optional in v1).
9. **Settings** — sound, haptics, chat filter, privacy, delete account/data.
10. **Report / Moderation** — report player, blocked list.

Design requirements: large tap targets, clear turn indicator, colorblind-safe suits,
works on small phones and tablets/foldables, handle orientation + multi-window.

---

## 6. Data Model Sketch

```
User        (id, display_name, avatar, is_guest, created_at, banned_until)
Room        (id, pin, host_id, state, settings_json, created_at, closed_at)
Seat        (room_id, seat_no, user_id, stack, status, reconnect_token)
Hand        (room_id, hand_no, deck_commit, community_cards, pot_total, ended_at)
Action      (hand_id, seq, user_id, type, amount, created_at)
ChatMessage (room_id, user_id, text, created_at, flagged)  -- ephemeral
Report      (reporter_id, target_id, reason, context, created_at)
```

Server must persist enough to reconstruct a hand for dispute/anti-cheat review.

---

## 7. Play Store Compliance

Checklist to ship safely:

- [ ] **Developer account** ($25 one-time) + verified identity/payment profile.
- [ ] **App signing**: upload with **Play App Signing**; keep upload key safe.
- [ ] **AAB** format, correct `versionCode`/`versionName`, `minSdk`/`targetSdk` meet current Play requirements.
- [ ] **Privacy Policy** hosted URL (required when collecting any data).
- [ ] **Data Safety** form accurate: what is collected (IDs, chat, approximate location?), encrypted in transit, deletion available.
- [ ] **Account/data deletion**: in-app path + web URL if accounts exist.
- [ ] **Content rating (IARC questionnaire)**: poker = **simulated gambling**; expect a mature/18+ rating and possible **regional restrictions**.
- [ ] **Gambling policy**: explicitly **in-game money only, no real-money wagering, no cash-out, no wagering of real value**. Document this in the listing. Do **not** use real-world gambling branding or terms implying real money.
- [ ] **User-generated content policy**: chat requires moderation, reporting, and blocking — implement all three.
- [ ] **Permissions**: only declare what's used; justify sensitive ones; avoid unnecessary `QUERY_ALL_PACKAGES`, background location, etc.
- [ ] **Ads**: disclose ads, comply with Google Ads/Play families policy, cap frequency, never interrupt a hand, and keep ads clearly separate from gameplay.
- [ ] **IAP / cosmetic bundles**: use Google Play Billing, disclose prices, no deceptive monetization, no pay-to-win, no real-value prizes; correct refund handling.
- [ ] **Families/COPPA**: if not targeting children, mark appropriately and gate age.
- [ ] **Target audience & content**: set correctly; gambling themes affect audience eligibility.
- [ ] **Store listing**: screenshots, short/full description, feature graphic, icon, no misleading claims.
- [ ] **Testing tracks**: internal → closed → open → production; monitor Android vitals (crashes/ANR).
- [ ] **Crash reporting & analytics** disclosed in Data Safety.
- [ ] **Open-source licenses** and third-party SDK compliance.
- [ ] **Security**: no hardcoded secrets, no debug logging of PII, ProGuard/R8 enabled.

> Consult current Google Play "Real-Money Gambling, Games, and Contests" and
> "User-Generated Content" policies before submission — they change over time and
> simulated gambling can face regional restrictions.

---

## 8. Problems That Can Occur (and how to handle them)

### 8.1 Host problems
- **Host disconnects / leaves** → Game stalls. *Fix:* host migration (auto-transfer to next player) or "host abandoned" auto-pause + promote; never let host be the state authority.
- **Host rage-quits or abuses kicks** → *Fix:* kick cooldowns, log actions, allow room rejoin for non-kicked players, report host.
- **Host modifies client to cheat** → *Fix:* server-authoritative engine; host has no special card knowledge.
- **Host changes settings mid-hand** → *Fix:* only allow between hands; validate server-side.
- **Host device backgrounded/killed** → still fine because server runs the game.

### 8.2 Connectivity / mobile realities
- **Flaky mobile networks, handoffs WiFi↔cellular** → *Fix:* auto-reconnect with exponential backoff, state resync, brief grace period.
- **App backgrounded / Doze / battery saver** → turn timers must be server-side; auto-fold on timeout; FCM reconnect nudge.
- **Duplicate/out-of-order/late actions** → *Fix:* idempotency keys, `seq` ordering, server rejects stale actions.
- **Clock skew on timers** → server is the single source of truth for time.
- **Simultaneous disconnect of many players** → degrade gracefully, pause table, resume.
- **Reconnect desync** → always resend full authoritative snapshot, never assume client state.

### 8.3 Join / room problems
- **PIN collisions or guessed PINs** → regenerate on conflict, rate-limit, expire, optional password.
- **Room full / closed / locked** → clear error messages, no partial joins.
- **Name collisions or offensive names** → uniqueness suffix + profanity filter.
- **Kicked player rejoins** → ban list per room tied to account/device.
- **Dozens of stale rooms** → TTL cleanup, capacity limits, abuse throttling.
- **Join race (two players grab last seat)** → atomic seat reservation server-side.

### 8.4 Game-logic problems
- **Side pots / all-in with multiple stacks** → rigorous, well-tested pot-splitting algorithm.
- **Split pot odd chips** → deterministic rule (e.g., first seat left of button).
- **Min-raise / re-raise edge cases** → follow exact NLHE rules; unit test.
- **Betting round ending conditions** → careful state machine.
- **Chip conservation drift** → assert total chips invariant every hand; alert on mismatch.
- **Disconnect during own turn** → auto check/fold after timer.
- **Rebuy exploits / chip inflation** → host policy, audit, cap.
- **Time-out while all-in** → no action needed; handle correctly.
- **Misdeal / server crash mid-hand** → recover from snapshot; void hand and refund if unrecoverable.
- **Illegal action replay / double submit** → dedupe by action ID.

### 8.5 Cheating & abuse
- **Collusion (players sharing cards off-platform)** → detection heuristics, reporting, server logs.
- **Multi-accounting** → device/account signals, limits.
- **Modified client / API abuse** → server validation, rate limits, integrity checks, root/tamper signals (careful with Play policy).
- **Card-peeking via memory inspection** → never send other hole cards to client; optionally obfuscate.
- **RNG trust concerns** → CSPRNG + provable fairness / third-party certification.
- **Chat spam, harassment, scams** → rate limit, filter, mute, block, report, moderator tools.
- **DDoS / brute-force PIN** → rate limiting, WAF/CDN, monitoring.

### 8.6 Store / legal / policy problems
- **Gambling policy rejection** → in-game money only, no cash-out, no real-world gambling branding, correct content rating; real money limited to cosmetics/ads.
- **Regional restrictions** for simulated gambling → geo-gating or store-level restriction.
- **Missing privacy policy / inaccurate Data Safety** → rejection or removal.
- **UGC policy** → must ship chat moderation + report + block before enabling chat.
- **Account deletion requirement** → implement in-app and web.
- **Copyright/trademark** → don't use real casino/brand names or card back art you don't own.
- **Accessibility lawsuits/quality** → content descriptions, contrast, scalable text.
- **Third-party SDK data leakage** → audit SDKs, keep Data Safety accurate.

### 8.7 UX / device problems
- **Small screens, notches, foldables, tablets** → responsive Compose layout; test matrix.
- **Orientation changes mid-hand** → preserve state (ViewModel + saved state).
- **Accessibility** → TalkBack labels, colorblind suit indicators, large touch targets.
- **Low-end devices / battery** → efficient rendering, avoid busy animations, test on Go devices.
- **Localization** → externalize strings; text expansion in other languages.
- **Notification/Doze permission** → don't rely on exact alarms; use FCM.

### 8.8 Operations
- **Server scaling at peak** → load test, autoscale, per-room isolation.
- **Redis/DB outage** → graceful pause, retry, don't lose chip state.
- **Deploy during live games** → drain/route rooms, version negotiation.
- **Observability** → metrics, structured logs, alerting, per-hand audit trail.

---

## 9. Milestones

**M0 — Foundations**
- Project setup, CI, signing config, Compose skeleton, backend skeleton, WebSocket echo.

**M1 — Rooms & Lobby**
- Create/join by PIN, lobby UI, presence, host kick/lock, reconnect tokens.

**M2 — Game Engine**
- Full NLHE engine + tests (hand eval, betting, side pots), server-authoritative play.

**M3 — Table UI & Chat**
- Table screen, action bar, timers, showdown; chat with filter/rate limit/mute/report.

**M4 — Hardening**
- Reconnect/resync, anti-cheat basics, rate limits, crash reporting, accessibility pass.

**M5 — Play Store**
- Privacy policy, Data Safety, content rating, store listing, internal→closed→open→production.

---

## 10. Testing Plan

- **Unit tests**: hand evaluator (exhaustive + property-based), pot splitting, betting legality.
- **Simulation/fuzz**: millions of random hands to assert chip conservation and no illegal states.
- **Integration**: join→play→disconnect→reconnect→showdown across mocked sockets.
- **Load**: many concurrent rooms, message throughput, reconnect storms.
- **Manual matrix**: small phone, tablet, foldable, low-end, slow network, airplane-mode toggles.
- **Security**: auth bypass, action spoofing, PIN brute force, replay, malformed messages.
- **Store pre-flight**: Data Safety accuracy, permission audit, privacy policy, content rating.

---

## 11. Open Decisions

- Native Kotlin vs Flutter (decide before M0; affects everything).
- Self-hosted backend vs managed (Firebase/Supabase/Agones).
- Exact in-game chip economy (chips are **not** purchasable; only cosmetics are).
- Ad frequency/placement policy (after game, after win) and whether to offer an ad-free option.
- Cosmetic bundle lineup and pricing; Google Play Billing configuration.
- Age gate / regional gating for simulated gambling.
- Provable-fairness RNG in v1 or later.
