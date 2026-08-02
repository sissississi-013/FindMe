import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { feedPosts, remixes } from "../../../db/schema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const channel = url.searchParams.get("channel")?.trim() || "festival";
  const ownerId = url.searchParams.get("ownerId")?.trim();

  try {
    const filter = channel === "mine" && ownerId
      ? eq(feedPosts.ownerId, ownerId)
      : eq(feedPosts.channel, channel);
    const rows = await getDb()
      .select({ post: feedPosts, remix: remixes })
      .from(feedPosts)
      .innerJoin(remixes, eq(feedPosts.remixId, remixes.id))
      .where(filter)
      .orderBy(desc(feedPosts.createdAt))
      .limit(40);

    return Response.json({
      posts: rows.map(({ post, remix }) => ({
        ...post,
        remix: { ...remix, clipIds: JSON.parse(remix.clipIds) },
      })),
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load feed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      remixId?: string;
      ownerId?: string;
      channel?: string;
      caption?: string;
    };
    const remixId = payload.remixId?.trim();
    const ownerId = payload.ownerId?.trim();
    const channel = payload.channel?.trim();
    if (!remixId || !ownerId || !channel) {
      return Response.json({ error: "remixId, ownerId, and channel are required" }, { status: 400 });
    }

    const db = getDb();
    const [ownedRemix] = await db
      .select({ id: remixes.id })
      .from(remixes)
      .where(and(eq(remixes.id, remixId), eq(remixes.ownerId, ownerId)))
      .limit(1);
    if (!ownedRemix) return Response.json({ error: "Remix not found" }, { status: 404 });

    const existing = await db
      .select({ id: feedPosts.id })
      .from(feedPosts)
      .where(and(eq(feedPosts.remixId, remixId), eq(feedPosts.channel, channel)))
      .limit(1);
    if (existing[0]) return Response.json({ post: existing[0], alreadyPosted: true });

    const post = {
      id: crypto.randomUUID(),
      remixId,
      ownerId,
      channel,
      caption: payload.caption?.trim() || "My Outside Lands day, remixed.",
      createdAt: new Date().toISOString(),
    };
    await db.insert(feedPosts).values(post);
    return Response.json({ post }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to publish remix" }, { status: 500 });
  }
}
