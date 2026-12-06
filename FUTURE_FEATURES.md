# Poker With Friends — Future / Optional Features

Features that are **not required for v1** but are natural additions. Each entry
includes why it matters, the main design considerations, and a rough effort/risk
tag so they can be prioritized later. None of these are needed to ship a solid
private-room poker app.

> Prioritization legend: **S** = small effort, **M** = medium, **L** = large.
> **Risk** flags policy, security, or cost concerns.

---

## 1. Public Lobbies & Matchmaking

Open tables anyone can browse and join without a PIN.

- Lobby browser: list of public tables with stakes, seats open, region, tags.
- Quick-play matchmaking by stake/blind level and player count.
- Filters: game variant, stakes, region, casual vs competitive.
- Room names/descriptions (moderated) and table themes.
- **Considerations**: needs anti-abuse, collusion detection, chat moderation at scale,
  seat reservation races, and a way to report tables.
- **Effort:** L · **Risk:** moderate (abuse, moderation, moderation staffing).

## 2. Play vs Computer (AI Bots)

Single-player or fill-empty-seats bots.

- Difficulty tiers: casual, solid, aggressive, "pro" (rule-based → CFR/GTO-lite).
- Bots fill empty seats in private rooms (with host opt-in).
- Practice mode offline against bots (no server round-trip).
- **Considerations**: fairness (bots must follow same info limits — no peeking),
  bot behavior pacing/realism, and ensuring bots don't ruin social atmosphere.
  Offline bots require a local engine (share game logic with server).
- **Effort:** M–L (depends on AI quality) · **Risk:** low (but Play policy: keep it virtual-only).

## 3. Voice Chat

In-room voice during play.

- Push-to-talk vs open mic; per-player mute; host moderation.
- Integrate a real-time audio SDK (WebRTC / LiveKit / Agora) rather than building from scratch.
- **Considerations**: microphone permission justification for Play, privacy disclosure,
  data usage, moderation/reporting for voice, echo/background noise, battery,
  and regional/privacy law (recording consent). Voice is UGC and needs reporting/muting.
- **Effort:** L · **Risk:** high (permissions, privacy, moderation, cost).

## 4. Tournaments

Scheduled or sit-and-go multi-table tournaments.

- Blind schedules, late registration, rebuys/add-ons, payouts, table balancing.
- Leaderboards and results.
- **Considerations**: complex table-breaking logic, payout math, longer sessions,
  and much heavier server orchestration.
- **Effort:** L · **Risk:** low–moderate.

## 5. Friends, Social & Invites

- Friend list, online presence, direct invites.
- Shareable invite links (deep links) in addition to PIN.
- Recent-players list, "invite your table" flow.
- **Considerations**: account system, blocking, privacy controls.
- **Effort:** M · **Risk:** low.

## 6. Stats, Achievements & Progression

- Hand history, win rate, VPIP-style stats (optional/advanced), session summaries.
- Achievements/badges ("first royal flush", "won a 9-player table").
- Season/XP progression, cosmetic unlocks.
- **Considerations**: stats can enable cheating analysis but also privacy concerns;
  make sharing opt-in.
- **Effort:** M · **Risk:** low.

## 7. Spectator Mode & Hand Replays

- Join a table read-only; watch friends play.
- Replay past hands with action timeline (hole cards revealed only at end).
- Share a replay/highlight.
- **Considerations**: hidden-info integrity in replays, storage, and privacy of chat.
- **Effort:** M–L · **Risk:** low–moderate (info leakage).

## 8. More Game Variants

- Omaha / Omaha Hi-Lo, Short Deck (6+), Seven-Card Stud, Pineapple.
- Mixed games and dealer's choice.
- **Considerations**: separate evaluators and betting rules; lots of testing.
- **Effort:** M per variant · **Risk:** low.

## 9. Table Customization & Cosmetics

- Card backs, table felts, chip sets, avatars, emotes, themes.
- Cosmetic-only monetization (no pay-to-win, no loot boxes — or carefully comply with policy).
- **Considerations**: asset licensing, IAP policy, gacha/loot-box disclosure rules.
- **Effort:** M · **Risk:** moderate (IAP + loot-box policy).

## 10. Rich Chat & Emotes

- Emote packs, animated reactions, voice-note clips (moderated), GIFs.
- Table-side quick reactions and "throw a tomato" style fun interactions.
- **Considerations**: UGC moderation burden grows quickly.
- **Effort:** M · **Risk:** moderate (moderation).

## 11. Notifications & Re-engagement

- "Your friend invited you", "your turn" push, tournament starting soon.
- Deep links into rooms.
- **Considerations**: permission prompt timing, FCM setup, notification fatigue.
- **Effort:** S–M · **Risk:** low.

## 12. Monetization (Virtual Only)

- Cosmetic IAP, optional ad-supported mode, premium subscription (ad-free + perks).
- **Must stay non-gambling**: never sell chips that can be cashed out; no real-value prizes.
- **Considerations**: Play billing, refunds, regional pricing, parent/age controls.
- **Effort:** M · **Risk:** moderate–high (policy).

## 13. Localization & Accessibility+

- Multiple languages, RTL support, region-specific formats.
- Enhanced accessibility: full TalkBack flows, colorblind modes, motor-accessibility options.
- **Effort:** M · **Risk:** low.

## 14. Cross-Platform

- iOS, web client, or desktop companion sharing the same backend.
- **Considerations**: client parity, design system reuse, store compliance per platform.
- **Effort:** L · **Risk:** low–moderate.

## 15. Anti-Cheat & Fairness Plus

- Provable-fairness RNG (commit–reveal), third-party RNG certification.
- Collusion detection dashboards, hand-audit tooling, shadow-banning.
- **Considerations**: trust-building and competitive integrity; certification cost/time.
- **Effort:** M–L · **Risk:** low (but ongoing operational cost).

## 16. Offline / LAN Play

- Local Wi-Fi or hotspot play without internet (host-as-server or LAN discovery).
- **Considerations**: reopens NAT/authority problems; keep engine abstracted to reuse.
- **Effort:** L · **Risk:** moderate.

## 17. Advanced Host Tools

- Hand history export for the table, dispute review, "undo last action" (admin only).
- Custom blind structures, scheduled breaks, run-it-twice, straddles.
- **Effort:** S–M each · **Risk:** low.

---

## Suggested Prioritization

| Priority | Feature | Why |
|----------|---------|-----|
| Next | Notifications & deep-link invites | Cheap, boosts retention |
| Next | Friends & invites | Strengthens the "with friends" core |
| Next | Stats / hand replays | Low risk, high engagement |
| Later | Play vs computer | Great for empty tables & practice |
| Later | Public lobbies | Big growth lever but heavy moderation |
| Later | Tournaments | Deep feature, large effort |
| Careful | Voice chat | High policy/privacy/cost burden |
| Careful | Monetization / cosmetics | Policy-sensitive; do after core is stable |

## Cross-Cutting Warnings

- **Play Store drift**: policies for gambling-themed, UGC, voice, and IAP apps change;
  re-check before each of these features ships.
- **Moderation scales badly**: every social feature (public lobbies, voice, emote packs)
  multiplies moderation and abuse-handling work — budget for it.
- **Keep the engine shared**: if you add offline/bots/tournaments, reuse one server-side
  rules engine instead of forking game logic.
- **Virtual-only stays virtual-only**: any real-money or cash-out feature changes the
  app's legal category and Play Store eligibility entirely.
