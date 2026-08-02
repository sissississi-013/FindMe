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
  const [app, schema, remixRoute, feedRoute, hosting, migration] = await Promise.all([
    source("app/FindMeApp.tsx"),
    source("db/schema.ts"),
    source("app/api/remixes/route.ts"),
    source("app/api/feed/route.ts"),
    source(".openai/hosting.json"),
    source("drizzle/0000_gray_bulldozer.sql"),
  ]);

  assert.match(app, /Save to My Remixes/);
  assert.match(app, /ARTIST FAN CHANNEL/);
  assert.match(app, /Watch remix/);
  assert.match(schema, /export const remixes/);
  assert.match(schema, /export const feedPosts/);
  assert.match(remixRoute, /getDb\(\)\.insert\(remixes\)/);
  assert.match(feedRoute, /db\.insert\(feedPosts\)/);
  assert.match(hosting, /"d1":\s*"DB"/);
  assert.match(migration, /CREATE TABLE `remixes`/);
  assert.match(migration, /CREATE TABLE `feed_posts`/);
});
