import { api } from "../../../convex/_generated/api";
import { getConvexClient } from "../../../lib/convex-server";

function serializeRemix(remix: {
  publicId: string;
  ownerId: string;
  title: string;
  dayLabel: string;
  primaryArtist: string;
  clipIds: string[];
  videoUrl: string;
  createdAt: string;
  updatedAt: string;
}) {
  return { ...remix, id: remix.publicId };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const channel = url.searchParams.get("channel")?.trim() || "festival";
  const ownerId = url.searchParams.get("ownerId")?.trim();

  try {
    const rows = await getConvexClient().query(api.feed.list, { channel, ownerId });
    return Response.json({
      posts: rows.map((post) => ({
        ...post,
        id: post.publicId,
        remix: serializeRemix(post.remix),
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

    const post = await getConvexClient().mutation(api.feed.publish, {
      remixPublicId: remixId,
      ownerId,
      channel,
      caption: payload.caption?.trim() || "My Outside Lands day, remixed.",
    });
    return Response.json({ post }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to publish remix" }, { status: 500 });
  }
}
