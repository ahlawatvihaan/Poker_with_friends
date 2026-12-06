# Tech Stack — AI-First Development

For AI-driven development, optimize for **one typed language, boring well-documented
tools, managed infrastructure, and tests as guardrails** — not for theoretical
performance. The goal is to maximize the share of work an AI agent can do correctly
and to make its output easy to verify.

---

## Recommended Stack

| Layer | Choice | Why it's AI-friendly |
|---|---|---|
| Language | **TypeScript (strict) everywhere** | One language, shared types, huge training corpus |
| Monorepo | **pnpm workspaces + Turborepo** (or npm workspaces) | `apps/mobile`, `apps/server`, `packages/engine`, `packages/protocol` |
| Mobile | **Expo SDK 58 + Expo Router** + Zustand | Conventional, well-documented, AI writes it reliably |
| Shared protocol | **Zod** schemas → inferred TS types | Single source of truth for REST + socket messages |
| Engine | **Pure TS package**, zero deps, Vitest | Deterministic, testable, reused by server + bots/offline |
| Server | **Node 22 LTS + Fastify + Socket.IO** | Socket.IO gives rooms, acks, and reconnection for free |
| Database | **Postgres (Neon) + Prisma** | Prisma is the most AI-familiar ORM; migrations are explicit |
| Live state | **Redis (Upstash)** | Room state, presence, rate limits, pub/sub |
| Auth | Guest JWT + optional Google (or Supabase Auth) | Keeps scope small |
| Tests | **Vitest**, RN Testing Library, **Maestro** (E2E), k6 (load) | Machine-checkable guardrails for AI output |
| CI/CD | **GitHub Actions + EAS Build/Submit** | Automated lint/typecheck/test/export, Play Store builds |
| Observability | Sentry + Pino + PostHog | AI can wire standard SDKs |

### Proposed monorepo layout

```
poker-with-friends/
├─ apps/
│  ├─ mobile/          # Expo + Expo Router (React Native)
│  └─ server/          # Fastify + Socket.IO, authoritative game server
├─ packages/
│  ├─ engine/          # pure TS poker rules, evaluator, side pots, tests
│  └─ protocol/        # Zod schemas + inferred types shared by app/server
├─ package.json
├─ pnpm-workspace.yaml
└─ turbo.json
```

---

## If You Want AI to Do the Backend Too (Least DevOps)

- **Convex** — TypeScript functions, realtime queries, scheduled jobs, auth.
  Best fit for authoritative turn-based logic; fewest moving parts.
- **Supabase** — Postgres + Auth + Realtime + Edge Functions. Better if you want
  SQL and portability.
- **Trade-off**: less control and portability, but far less infrastructure for the
  AI to get wrong.

---

## Avoid for AI-First Development

- Go / Elixir / Rust microservices
- Unity
- Multi-language backends
- Self-managed Kubernetes
- Obscure or unmaintained poker engines

These increase the AI failure rate and the cost of debugging.

---

## Non-Negotiables Even If AI Does the Work

- **Engine is pure, deterministic, and property-tested** — simulate millions of
  hands and assert chip conservation and legal actions.
- **Server is authoritative** — never trust the client for chips, cards, or turn state.
- **Type-safe protocol** between app and server (Zod at every boundary).
- **Real-device testing** — AI can't feel latency, touch targets, or UX.
- **Play Store policy and legal decisions are yours**, not the AI's.
- **CI gates every change** — lint, typecheck, tests, and a bundle export must pass
  before anything ships.

---

## Next Step

Expo is already scaffolded at the repo root. The natural next move is restructuring
into the monorepo above: `apps/mobile` (move the current Expo app),
`apps/server`, `packages/engine`, and `packages/protocol`.
