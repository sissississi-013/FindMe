import { api } from "../../../convex/_generated/api";
import { getConvexClient } from "../../../lib/convex-server";

type RemixPayload = {
  ownerId?: string;
  title?: string;
  dayLabel?: string;
  primaryArtist?: string;
  clipIds?: string[];
  videoUrl?: string;
};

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
  const ownerId = new URL(request.url).searchParams.get("ownerId")?.trim();
  if (!ownerId) return Response.json({ error: "ownerId is required" }, { status: 400 });

  try {
    const rows = await getConvexClient().query(api.remixes.listMine, { ownerId });
    return Response.json({ remixes: rows.map(serializeRemix) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load remixes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RemixPayload;
    const ownerId = payload.ownerId?.trim();
    const clipIds = payload.clipIds?.filter(Boolean) ?? [];
    if (!ownerId || clipIds.length === 0) {
      return Response.json({ error: "ownerId and at least one clip are required" }, { status: 400 });
    }

    const remix = await getConvexClient().mutation(api.remixes.save, {
      ownerId,
      title: payload.title?.trim() || "Friday, in motion",
      dayLabel: payload.dayLabel?.trim() || "Friday · Outside Lands",
      primaryArtist: payload.primaryArtist?.trim() || "Wet Leg",
      clipIds,
      videoUrl: payload.videoUrl?.trim() || "/videos/festival-walk.mp4",
    });
    return Response.json({ remix: serializeRemix(remix) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save remix" }, { status: 500 });
  }
}
