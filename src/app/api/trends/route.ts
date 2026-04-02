import { NextRequest, NextResponse } from "next/server";
import { getTrends } from "@/lib/fetcher";

export async function GET(request: NextRequest) {
  const platform = request.nextUrl.searchParams.get("platform") as "android" | "ios" | undefined;
  const trends = await getTrends(platform || undefined);
  return NextResponse.json(trends);
}
