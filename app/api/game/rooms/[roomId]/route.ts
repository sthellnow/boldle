import { NextResponse } from "next/server";
import { getRoom } from "@/lib/rooms";

const NO_STORE = { "Cache-Control": "no-store" };

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { roomId: string } }) {
  if (!/^\d{6}$/.test(params.roomId)) {
    return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404, headers: NO_STORE });
  }
  try {
    const room = await getRoom(params.roomId);
    if (!room) return NextResponse.json({ error: "ROOM_NOT_FOUND" }, { status: 404, headers: NO_STORE });
    return NextResponse.json({ roomId: room.roomId, expiresAt: room.expiresAt }, { headers: NO_STORE });
  } catch (error) {
    console.error("Failed to look up a game room:", error);
    return NextResponse.json({ error: "ROOM_SERVICE_UNAVAILABLE" }, { status: 503, headers: NO_STORE });
  }
}
