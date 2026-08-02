# FindMe

FindMe is a video-first festival compass built for Outside Lands. Fans can discover location-pinned clips, navigate to moments and rally points, find their crew, and remix the day into something worth saving and sharing.

**Live demo:** [findme-festival-compass.vercel.app](https://findme-festival-compass.vercel.app)

## What it does

- Separates video discovery from friend and rally navigation so the map stays readable.
- Places festival clips on the map and connects each clip to a stage, artist, and route.
- Uses device location for nearby recommendations and point-to-point festival guidance.
- Saves personal day remixes and publishes them to festival or artist fan channels.
- Caches the core app shell and patron map for degraded-connectivity conditions.

## Architecture

- **Next.js + Vercel** serve the web app and server-side API routes.
- **Convex** stores remixes and feed posts and provides the realtime foundation for crew presence, approximate locations, rallies, check-ins, and artist channels.
- **JamBase** supplies festival event and artist data through a server-only API proxy. The JamBase key is never exposed to browser code.

## Run locally

```bash
npm install
npx convex dev
npm run dev:vercel
```

Set these values in `.env.local` using credentials from your own Convex and JamBase projects:

```dotenv
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url
CONVEX_URL=your_convex_deployment_url
JAMBASE_API_KEY=your_jambase_api_key
```

Environment files and Vercel project metadata are intentionally ignored by Git. Do not put secret values in source files or variables prefixed with `NEXT_PUBLIC_`.

## Deploy

Deploy Convex functions first, configure the three environment variables in Vercel, then deploy the Next.js app:

```bash
npx convex deploy
vercel --prod
```

## Prototype media

The local map and Pulse clips use lightweight Mixkit stock-video mocks under the Mixkit Stock Video Free License:

- Audience of a music festival — Mixkit 4185
- DJ playing music on stage — Mixkit 4026
- Audience at a concert — Mixkit 4269
- Hyperlapse of a festival esplanade — Mixkit 4139

The festival map image is used as a prototype reference for the OutsideLLMs buildathon.
