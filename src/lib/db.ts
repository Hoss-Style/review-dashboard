import { sql } from "@vercel/postgres";

export { sql };

export interface ReviewRow {
  id: string;
  platform: "android" | "ios";
  author: string;
  title: string | null;
  text: string;
  score: number;
  url: string;
  date: string;
  version: string | null;
  thumbs_up: number;
  fetched_at: string;
}

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL CHECK (platform IN ('android', 'ios')),
      author TEXT,
      title TEXT,
      text TEXT,
      score INTEGER,
      url TEXT,
      date TIMESTAMPTZ,
      version TEXT,
      thumbs_up INTEGER DEFAULT 0,
      fetched_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_platform ON reviews(platform)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_date ON reviews(date)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_score ON reviews(score)`;
}
