import { NextResponse } from "next/server";
import { fetchAndStoreGoogleReviews, fetchAndStoreAppleReviews } from "@/lib/fetcher";

export async function POST() {
  try {
    const [googleNew, appleNew] = await Promise.all([
      fetchAndStoreGoogleReviews(),
      fetchAndStoreAppleReviews(),
    ]);

    return NextResponse.json({
      success: true,
      newReviews: { android: googleNew, ios: appleNew, total: googleNew + appleNew },
    });
  } catch (error) {
    console.error("Fetch error:", error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
