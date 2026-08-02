import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { remixes } from "../../../db/schema";

type RemixPayload = {
  ownerId?: string;
  title?: string;
  dayLabel?: string;
  primaryArtist?: string;
  clipIds?: string[];
  videoUrl?: string;
};

export async function GET(request: Request) {
  const ownerId = new URL(request.url).searchParams.get("ownerId")?.trim();
  if (!ownerId) return Response.json({ error: "ownerId is required" }, { status: 400 });

  try {
    const rows = await getDb()
      .select()
      .from(remixes)
      .where(eq(remixes.ownerId, ownerId))
      .orderBy(desc(remixes.createdAt))
      .limit(20);
    return Response.json({ remixes: rows.map((row) => ({ ...row, clipIds: JSON.parse(row.clipIds) })) });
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

    const now = new Date().toISOString();
    const remix = {
      id: crypto.randomUUID(),
      ownerId,
      title: payload.title?.trim() || "Friday, in motion",
      dayLabel: payload.dayLabel?.trim() || "Friday · Outside Lands",
      primaryArtist: payload.primaryArtist?.trim() || "Wet Leg",
      clipIds: JSON.stringify(clipIds),
      videoUrl: payload.videoUrl?.trim() || "/videos/festival-walk.mp4",
      createdAt: now,
      updatedAt: now,
    };

    await getDb().insert(remixes).values(remix);
    return Response.json({ remix: { ...remix, clipIds } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save remix" }, { status: 500 });
  }
}
