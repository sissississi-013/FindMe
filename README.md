# FindMe

![FindMe festival compass hero](public/findme-readme-hero.png)

FindMe is a video-first festival compass built for Outside Lands.

**Live demo:** [findme-festival-compass.vercel.app](https://findme-festival-compass.vercel.app)

## Project description

FindMe helps festival attendees, superfans, and artists connect through the moments happening around the official schedule. Fans can discover videos pinned to real festival locations, see which artist is performing nearby, navigate to interesting moments, find friends, and create rally points.

After the festival, fans can remix location-aware clips into a personal recap, save it, share it with the community, or publish it to an artist fan channel. FindMe does not replace the official festival app. It adds a living, social layer around scheduled performances.

## Core experience

- Separates video discovery from friend and rally navigation so the map stays readable.
- Places festival clips on the map and connects each clip to a stage, artist, and route.
- Uses device location for nearby recommendations and point-to-point festival guidance.
- Saves personal day remixes and publishes them to festival or artist fan channels.
- Caches the core app shell and patron map for degraded-connectivity conditions.

## Project architecture

```mermaid
flowchart LR
    User[Festival attendee] --> Web[Next.js web app]
    Web --> Geo[Browser geolocation]
    Web --> Cache[Service worker cache]
    Web --> API[Next.js server API routes]
    API --> JamBase[JamBase event and artist API]
    API --> Convex[Convex functions]
    Convex --> Data[(Convex database)]
    Web --> Map[Festival map and video pins]
```

The browser renders the festival map, video feed, routes, rallies, and remixes. Browser geolocation stays on the client and provides the attendee position used for nearby suggestions and navigation.

Next.js API routes form the server boundary. The JamBase route attaches trusted artist and schedule information without exposing the API key. The remix and feed routes call Convex functions, which validate requests and persist shared application data.

Convex currently stores saved remixes and festival feed posts. Its schema and functions also provide the realtime foundation for crew presence, approximate locations, rally points, check-ins, and artist channels.

## Tech stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Web application | Next.js 16, React 19, TypeScript | Mobile-first interface, server rendering, and API routes |
| Styling | CSS | Responsive festival map, reels, panels, and navigation |
| Hosting | Vercel | Public Next.js deployment and environment configuration |
| Backend | Convex | Functions, persistent data, and realtime application foundation |
| Festival data | JamBase API | Artist, performance, and schedule information |
| Location | Browser Geolocation API | User position, nearby suggestions, and route origins |
| Offline support | Service Worker and Cache API | Cached application shell and patron map |
| Testing | Node test runner and vinext production build | Workflow assertions and build verification |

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

- Audience of a music festival, Mixkit 4185
- DJ playing music on stage, Mixkit 4026
- Audience at a concert, Mixkit 4269
- Hyperlapse of a festival esplanade, Mixkit 4139

The festival map image is used as a prototype reference for the OutsideLLMs buildathon.
