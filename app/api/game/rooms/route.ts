import { NextResponse } from "next/server";
import { createRoom, isValidRoomExpiryMinutes } from "@/lib/rooms";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400, headers: NO_STORE });
  }
  const minutes = body && typeof body === "object" && "expiresInMinutes" in body
    ? body.expiresInMinutes
    : undefined;
  if (!isValidRoomExpiryMinutes(minutes)) {
    return NextResponse.json({ error: "INVALID_EXPIRY" }, { status: 400, headers: NO_STORE });
  }
  try {
    return NextResponse.json(await createRoom(minutes), { headers: NO_STORE });
  } catch (error) {
    console.error("Failed to create a game room:", error);
    return NextResponse.json({ error: "ROOM_SERVICE_UNAVAILABLE" }, { status: 503, headers: NO_STORE });
  }
}
