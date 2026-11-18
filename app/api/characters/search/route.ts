import { NextResponse } from "next/server";
import { search } from "@/lib/characters";

export function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 40);
  return NextResponse.json({ results: search(q) });
}
