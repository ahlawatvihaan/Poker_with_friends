# Server Deployment

The game server is a Fastify + Socket.IO process that keeps rooms in memory. This
guide deploys **one always-on instance** with TLS. Do not scale to multiple
instances until rooms and sessions move to Redis — a second instance would not
see the first instance's rooms.

## Requirements

- A host that supports long-lived WebSocket connections and HTTPS.
- A container runtime or a Node 22 runtime.
- A public hostname, for example `poker-api.example.com`.
- Health check path: `GET /health`.
- One instance only for v1.

## Environment variables

| Variable | Required | Example | Notes |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Enables production CORS behavior. |
| `PORT` | Host-dependent | `3001` | Most platforms inject this. |
| `HOST` | Recommended | `0.0.0.0` | Bind all interfaces inside the container. |
| `CORS_ORIGIN` | Only for web | `https://poker.example.com` | Comma-separated browser origins. Native apps ignore CORS. Leave empty if you do not host the web build. |

## Build and run with Docker

From the repository root:

```bash
docker build -t poker-with-friends-server .
docker run --rm -p 3001:3001 \
  -e NODE_ENV=production \
  -e HOST=0.0.0.0 \
  poker-with-friends-server
```

Verify:

```bash
curl -fsS http://localhost:3001/health
# {"ok":true,"service":"poker-server","rooms":0,"time":...}
```

## Fly.io outline

```bash
fly launch --no-deploy --name poker-with-friends-api
fly secrets set NODE_ENV=production
fly deploy
fly status
curl -fsS https://poker-with-friends-api.fly.dev/health
```

Set the app's internal port to `3001` and the health check to `/health`. Keep
`min_machines_running = 1` and a single machine. Disable auto-stop if the platform
offers it, otherwise the first player after an idle period waits for a cold start
and in-memory rooms are lost.

## Render / Railway outline

1. Create a new **Web Service** from the repository.
2. Choose **Docker** as the environment.
3. Set `NODE_ENV=production`.
4. Health check path: `/health`.
5. Instance count: **1**.
6. Enable WebSockets if the platform has a separate toggle.
7. Add the custom domain and wait for TLS to become active.

## DNS and TLS

- Point `poker-api.example.com` at the host.
- Wait for the certificate to be issued.
- Confirm both HTTPS and WSS work:

```bash
curl -fsS https://poker-api.example.com/health
```

Then set the mobile build variable:

```bash
EXPO_PUBLIC_SERVER_URL=https://poker-api.example.com
```

Production builds reject non-HTTPS URLs and missing values at startup.

## Operational checks

- Logs: confirm requests and socket connections appear in the host's log stream.
- Restart: redeploy and confirm `/health` returns 200 and the app reconnects.
- Abuse: the server already limits room creation (20 per IP per 10 minutes),
  failed joins (10 per IP per 10 minutes, then a 10-minute block), and reports
  (5 per player per 10 minutes). The values live in
  `apps/server/src/index.ts`; these counters are in memory and reset on restart.
- Moderation: the server logs `"player report"` entries with the room PIN,
  reporter, target, and reason. Alert on these log lines so reports get reviewed.
- Monitoring: add uptime checks on `/health` and alert on repeated failures.
- Backups: none needed for v1 because rooms are ephemeral. Add Redis/Postgres
  before promising persistence.

## Data protection

- Terminate TLS at the host or proxy.
- Restrict player-report logs to moderation use and never log session tokens.
- Restrict access to the host dashboard and environment variables.
- Review the host's log retention against the privacy policy.

## Scaling later

Before running more than one instance:

1. Move rooms and sessions to Redis (with a TTL at least as long as a game).
2. Add the Socket.IO Redis adapter for cross-instance broadcasts.
3. Enable sticky sessions if the platform requires them.
4. Add Postgres only if you need hand history or accounts.
