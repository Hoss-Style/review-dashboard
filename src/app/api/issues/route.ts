import { NextRequest, NextResponse } from "next/server";
import { detectIssues } from "@/lib/fetcher";

export async function GET(request: NextRequest) {
  const platform = request.nextUrl.searchParams.get("platform") as "android" | "ios" | undefined;
  const issues = await detectIssues(platform || undefined);
  return NextResponse.json(issues);
}
