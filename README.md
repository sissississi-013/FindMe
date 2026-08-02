# FindMe

FindMe is a mobile-first Outside Lands festival companion. It helps people find their crew, choose a reachable next set, route to festival essentials, and keep the useful parts working when service drops.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

The interactive prototype works without credentials. Add `JAMBASE_API_KEY` only to the server environment to enable the full Outside Lands archive. Never expose that key in client code.

## Data and realtime

- The map base is the official 2026 Outside Lands patron map.
- `app/api/jambase/route.ts` proxies the JamBase festival archive server-side.
- `convex/` contains the crew presence, approximate location, rally point, and check-in schema.
- The service worker caches the shell and patron map for degraded-connectivity use.

## Prototype video sources

The local map and Pulse clips are lightweight Mixkit stock-video mocks, used under the Mixkit Stock Video Free License:

- Audience of a music festival — Mixkit 4185
- DJ playing music on stage — Mixkit 4026
- Audience at a concert — Mixkit 4269
- Hyperlapse of a festival esplanade — Mixkit 4139

Convex must be configured with an active team before running its deployment command.
