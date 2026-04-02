import gplay from "google-play-scraper";
import store from "app-store-scraper";
import { sql, initDb, type ReviewRow } from "./db";

const GOOGLE_PACKAGE = "com.studyfetch.mobile.v2";
const APPLE_ID = 6663574866;

export async function fetchAndStoreGoogleReviews(): Promise<number> {
  await initDb();
  let totalNew = 0;

  for (const sort of [gplay.sort.NEWEST, gplay.sort.RELEVANCE, gplay.sort.RATING]) {
    try {
      const reviews = await gplay.reviews({
        appId: GOOGLE_PACKAGE,
        sort,
        num: 150,
      });

      for (const r of reviews.data) {
        const result = await sql`
          INSERT INTO reviews (id, platform, author, title, text, score, url, date, version, thumbs_up)
          VALUES (
            ${"android_" + r.id},
            'android',
            ${r.userName || "Anonymous"},
            ${r.title || null},
            ${r.text || ""},
            ${r.score},
            ${r.url || `https://play.google.com/store/apps/details?id=${GOOGLE_PACKAGE}&reviewId=${r.id}`},
            ${new Date(r.date).toISOString()},
            ${r.version || null},
            ${r.thumbsUp || 0}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        if (result.rowCount && result.rowCount > 0) totalNew++;
      }
    } catch (e) {
      console.error(`Google fetch (sort=${sort}) failed:`, e);
    }
  }

  return totalNew;
}

export async function fetchAndStoreAppleReviews(): Promise<number> {
  await initDb();
  let totalNew = 0;

  for (let page = 1; page <= 5; page++) {
    try {
      const reviews = await store.reviews({
        id: APPLE_ID,
        sort: store.sort.RECENT,
        page,
      });

      for (const r of reviews) {
        const result = await sql`
          INSERT INTO reviews (id, platform, author, title, text, score, url, date, version, thumbs_up)
          VALUES (
            ${"ios_" + r.id},
            'ios',
            ${r.userName || "Anonymous"},
            ${r.title || null},
            ${r.text || ""},
            ${r.score},
            ${r.url || `https://apps.apple.com/app/id${APPLE_ID}`},
            ${new Date(r.updated || r.date).toISOString()},
            ${r.version || null},
            ${0}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        if (result.rowCount && result.rowCount > 0) totalNew++;
      }
    } catch (e) {
      console.error(`Apple fetch (page=${page}) failed:`, e);
    }
  }

  return totalNew;
}

export async function getReviews(filters: {
  platform?: "android" | "ios";
  minScore?: number;
  maxScore?: number;
  search?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}): Promise<{ reviews: ReviewRow[]; total: number }> {
  await initDb();

  const conditions: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (filters.platform) {
    conditions.push(`platform = $${paramIndex++}`);
    values.push(filters.platform);
  }
  if (filters.minScore) {
    conditions.push(`score >= $${paramIndex++}`);
    values.push(filters.minScore);
  }
  if (filters.maxScore) {
    conditions.push(`score <= $${paramIndex++}`);
    values.push(filters.maxScore);
  }
  if (filters.search) {
    conditions.push(`(text ILIKE $${paramIndex} OR title ILIKE $${paramIndex})`);
    paramIndex++;
    values.push(`%${filters.search}%`);
  }
  if (filters.startDate) {
    conditions.push(`date >= $${paramIndex++}`);
    values.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push(`date <= $${paramIndex++}`);
    values.push(filters.endDate);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  const countResult = await sql.query(`SELECT COUNT(*) as count FROM reviews ${where}`, values);
  const total = parseInt(countResult.rows[0].count, 10);

  const dataResult = await sql.query(
    `SELECT * FROM reviews ${where} ORDER BY date DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
    [...values, limit, offset]
  );

  return { reviews: dataResult.rows as ReviewRow[], total };
}

export async function getTrends(platform?: "android" | "ios"): Promise<{
  ratingOverTime: { date: string; avg_score: number; count: number; platform: string }[];
  volumeByPlatform: { platform: string; count: number }[];
  ratingDistribution: { score: number; count: number; platform: string }[];
}> {
  await initDb();

  const platformFilter = platform ? `WHERE platform = '${platform}'` : "";

  const ratingResult = await sql.query(`
    SELECT
      TO_CHAR(date, 'YYYY-MM') as date,
      ROUND(AVG(score)::numeric, 2) as avg_score,
      COUNT(*) as count,
      platform
    FROM reviews
    ${platformFilter}
    GROUP BY TO_CHAR(date, 'YYYY-MM'), platform
    ORDER BY date
  `);

  const volumeResult = await sql.query(`
    SELECT platform, COUNT(*) as count FROM reviews ${platformFilter} GROUP BY platform
  `);

  const distResult = await sql.query(`
    SELECT score, COUNT(*) as count, platform FROM reviews ${platformFilter} GROUP BY score, platform ORDER BY score
  `);

  return {
    ratingOverTime: ratingResult.rows.map((r) => ({
      date: r.date,
      avg_score: parseFloat(r.avg_score),
      count: parseInt(r.count, 10),
      platform: r.platform,
    })),
    volumeByPlatform: volumeResult.rows.map((r) => ({
      platform: r.platform,
      count: parseInt(r.count, 10),
    })),
    ratingDistribution: distResult.rows.map((r) => ({
      score: r.score,
      count: parseInt(r.count, 10),
      platform: r.platform,
    })),
  };
}

export async function detectIssues(platform?: "android" | "ios"): Promise<{
  keyword: string;
  count: number;
  avgScore: number;
  reviews: ReviewRow[];
}[]> {
  await initDb();

  const platformFilter = platform ? `AND platform = '${platform}'` : "";

  const { rows: allNeg } = await sql.query(`
    SELECT * FROM reviews WHERE score <= 3 ${platformFilter} ORDER BY date DESC
  `);

  const issueKeywords = [
    "crash", "bug", "slow", "freeze", "error", "broken", "fix", "worst",
    "terrible", "horrible", "awful", "unusable", "laggy", "glitch",
    "loading", "update", "login", "logout", "password", "account",
    "notification", "battery", "memory", "storage", "sync",
    "payment", "subscription", "charge", "refund", "expensive",
    "ads", "ad", "spam", "privacy", "security",
    "ui", "design", "layout", "font", "dark mode",
    "camera", "photo", "video", "audio", "microphone",
    "offline", "connection", "wifi", "network", "internet",
    "ai", "flashcard", "quiz", "study", "notes", "tutor",
    "upload", "download", "export", "import", "pdf",
    "premium", "free", "trial", "cancel", "billing",
  ];

  const issues: { keyword: string; count: number; avgScore: number; reviews: ReviewRow[] }[] = [];

  for (const keyword of issueKeywords) {
    const matching = (allNeg as ReviewRow[]).filter(
      (r) =>
        r.text?.toLowerCase().includes(keyword) ||
        r.title?.toLowerCase().includes(keyword)
    ).slice(0, 20);

    if (matching.length >= 2) {
      const avgScore = matching.reduce((sum, r) => sum + r.score, 0) / matching.length;
      issues.push({
        keyword,
        count: matching.length,
        avgScore: Math.round(avgScore * 100) / 100,
        reviews: matching,
      });
    }
  }

  issues.sort((a, b) => b.count - a.count);
  return issues;
}
