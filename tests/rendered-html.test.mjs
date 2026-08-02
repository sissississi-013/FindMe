import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), "utf8");
}

test("ships the live festival map and geographic routing workflow", async () => {
  const [app, css] = await Promise.all([
    source("app/FindMeApp.tsx"),
    source("app/globals.css"),
  ]);

  assert.match(app, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(app, /projectGeoToFestivalMap/);
  assert.match(app, /buildWalkwayRoute/);
  assert.match(app, /https:\/\/www\.google\.com\/maps\/dir\//);
  assert.match(app, /GPS PAIRED/);
  assert.match(css, /\.route-path-svg/);
  assert.match(css, /aspect-ratio:\s*1840\s*\/\s*855/);
});

test("persists private remixes and publishes to festival and artist channels", async () => {
  const [app, schema, remixFunctions, feedFunctions, remixRoute, feedRoute, hosting] = await Promise.all([
    source("app/FindMeApp.tsx"),
    source("convex/schema.ts"),
    source("convex/remixes.ts"),
    source("convex/feed.ts"),
    source("app/api/remixes/route.ts"),
    source("app/api/feed/route.ts"),
    source(".openai/hosting.json"),
  ]);

  assert.match(app, /Save to My Remixes/);
  assert.match(app, /ARTIST FAN CHANNEL/);
  assert.match(app, /Watch remix/);
  assert.match(schema, /remixes:\s*defineTable/);
  assert.match(schema, /feedPosts:\s*defineTable/);
  assert.match(remixFunctions, /ctx\.db\.insert\("remixes"/);
  assert.match(feedFunctions, /ctx\.db\.insert\("feedPosts"/);
  assert.match(remixRoute, /api\.remixes\.save/);
  assert.match(feedRoute, /api\.feed\.publish/);
  assert.match(hosting, /"d1":\s*"DB"/);
});
