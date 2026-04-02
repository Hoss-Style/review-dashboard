import { NextRequest, NextResponse } from "next/server";
import { getReviews } from "@/lib/fetcher";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const reviews = await getReviews({
    platform: params.get("platform") as "android" | "ios" | undefined,
    minScore: params.get("minScore") ? Number(params.get("minScore")) : undefined,
    maxScore: params.get("maxScore") ? Number(params.get("maxScore")) : undefined,
    search: params.get("search") || undefined,
    startDate: params.get("startDate") || undefined,
    endDate: params.get("endDate") || undefined,
    limit: params.get("limit") ? Number(params.get("limit")) : 50,
    offset: params.get("offset") ? Number(params.get("offset")) : 0,
  });

  return NextResponse.json(reviews);
}
