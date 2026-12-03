import { NextResponse } from "next/server";
import { createRoom } from "@/lib/rooms";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400, headers: NO_STORE });
  }
  const hours = body && typeof body === "object" && "expiresInHours" in body
    ? body.expiresInHours
    : undefined;
  if (typeof hours !== "number" || !Number.isInteger(hours) || hours < 1 || hours > 168) {
    return NextResponse.json({ error: "INVALID_EXPIRY" }, { status: 400, headers: NO_STORE });
  }
  try {
    return NextResponse.json(await createRoom(hours), { headers: NO_STORE });
  } catch (error) {
    console.error("Failed to create a game room:", error);
    return NextResponse.json({ error: "ROOM_SERVICE_UNAVAILABLE" }, { status: 503, headers: NO_STORE });
  }
}
