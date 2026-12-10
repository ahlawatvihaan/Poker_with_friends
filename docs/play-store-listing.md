# Play Store Listing Kit

Draft copy and Play Console answers for Poker With Friends. Replace placeholders
before publishing.

## App identity

| Field | Value |
|---|---|
| App name | `Poker With Friends` |
| Package | `com.pokerwithfriends.app` |
| Category | Games → Card |
| Tags | Poker, Card game, Multiplayer, Casual |
| Default language | English (United States) |
| Contact email | `<support email>` |
| Privacy policy | `<https://.../privacy>` |
| Terms of service | `<https://.../terms>` |
| Ads | No |
| In-app purchases | No |

## Store listing copy

**Short description** (80 characters max):

```
Private play-money Texas Hold'em with friends. No cash, no prizes.
```

**Full description**:

```
Deal in from anywhere.

Poker With Friends is a private Texas Hold'em table for you and the people you
invite. Create a room, share the six-digit PIN, and play a hand in seconds. No
account, no downloads for your friends beyond the app, and no cash on the table.

PLAY WITH FRIENDS
• Create a private room and share a PIN
• Two to nine players at one table
• Host controls for starting, restarting, and seating

A FULL HOLD'EM TABLE
• Blinds, dealer button, and side pots
• Check, call, bet, raise, fold, and all-in
• Showdowns with the winning hand highlighted
• Rebuys when a player busts
• Resume your seat after a dropped connection

BUILT FOR THE MOOD
• Candlelit gothic table, programmed cards, and a landscape table view
• Display names and a built-in report action

PLAY MONEY ONLY
Chips are virtual, have no monetary value, and cannot be bought, sold, or cashed
out. There is no real-money gambling, no wagering, and no prizes of value. The
game is intended for adults 18 and over.

Poker With Friends is a game of skill and chance for entertainment. Play
responsibly.
```

> Keep the play-money disclaimer in the first screenful of the description. Do
> not describe chips as "winnings", "prizes", or anything exchangeable.

## Graphic assets

| Asset | Requirement | Notes |
|---|---|---|
| App icon | 512 × 512 PNG, 32-bit, no transparency | Use the existing gothic icon; check it is not cropped by the adaptive mask. |
| Feature graphic | 1024 × 500 PNG/JPEG, no transparency | Show the table, logo, and "Play money only" line if legible. |
| Phone screenshots | 2–8, 16:9 or 9:16, 320–3840 px | Capture from a real device: home, lobby, landscape table, raise sheet, showdown. |
| 7-inch tablet | Optional but recommended | Landscape table at 1024 × 600 or similar. |
| 10-inch tablet | Optional but recommended | Landscape table at 1280 × 800 or similar. |
| Promo video | Optional | A 30–60 s capture of a two-player hand works better than a trailer. |

Do not use the rejected photographic seated-player mockups. Use real app
captures only.

## Data safety answers

Declare only what the released build actually does.

| Question | Answer |
|---|---|
| Does your app collect or share required user data types? | Yes |
| Data types collected | Name (display name); App activity (game actions); Device or other IDs (session token stored on device) |
| Shared with third parties | No |
| Is data encrypted in transit? | Yes (HTTPS/WSS in production) |
| Can users request deletion? | Yes, via `<support email>`; rooms are in memory and are cleared on restart |
| Is data collection optional? | The display name is provided by the user; gameplay data is required to play |
| Purpose | App functionality; security and abuse prevention |
| Data sold | No |
| Advertising or marketing | No |
| Analytics or crash reporting | No (update this if Sentry/analytics is added) |

Notes:

- Free-text chat is disabled in v1. Do not declare Messages.
- Report records contain the reporter, target, room PIN, and reason; they are
  stored in server logs for moderation. Disclose this in the privacy policy.
- Server logs may contain IP addresses. Mention this in the privacy policy even
  if it is not a Play "data type" you elect to declare.

## Content rating questionnaire

| Question | Answer |
|---|---|
| Does the app contain gambling content? | Yes — simulated gambling (poker) |
| Does the app allow users to gamble with real money or items of value? | No |
| Does the app contain user-generated content or user-to-user interaction? | Yes — display names and online multiplayer |
| Can users interact online? | Yes |
| Does the app share user location? | No |
| Does the app contain violence, sexual content, drugs, or profanity? | Display names may contain profanity; they are filtered and reportable. No free-text chat. |
| Target age group | 18+ |

The expected rating is **Adults only 18+** or the equivalent mature rating.
Do not select "Everyone" for a poker game with online interaction.

## Target audience and ads

- Target audience: **18 and over**.
- Not designed for children; do not opt in to the Families program.
- Ads: **No**.
- In-app purchases: **No**.
- App access: no login. All content is available after creating a room.

## Reviewer instructions (App access)

Paste this into "App access → Instructions" so reviewers can reach the table:

```
Poker With Friends is a real-time multiplayer game and needs two devices.

1. On device A, tap "Create table", enter a display name, and note the
   six-digit PIN.
2. On device B, tap "Join table", enter the same PIN and a different display
   name.
3. On device A, tap "Start game". Both devices show the landscape table.
4. Use Check/Call, Bet/Raise, Fold, and the Seats panel. Use Report if needed.

There are no accounts, purchases, subscriptions, or free-text chat. The game is
play money only.
```

If review cannot use two devices, record a short unlisted video of a two-device
hand and link it in the same field.

## Store settings

- App category: Games → Card.
- Contains ads: No.
- In-app purchases: No.
- News app: No.
- COVID-19 contact tracing: No.
- Data safety: as above.
- Government app: No.
- Financial features: none.
- Health: none.
- Play App Signing: enabled.
- Countries: start with a small set, then expand after vitals are clean.
