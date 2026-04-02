"use client";

import { useState, useEffect, useCallback } from "react";

type Platform = "all" | "android" | "ios";

interface Review {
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
}

interface TrendData {
  ratingOverTime: { date: string; avg_score: number; count: number; platform: string }[];
  volumeByPlatform: { platform: string; count: number }[];
  ratingDistribution: { score: number; count: number; platform: string }[];
}

interface Issue {
  keyword: string;
  count: number;
  avgScore: number;
  reviews: Review[];
}

export default function Dashboard() {
  const [platform, setPlatform] = useState<Platform>("all");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [trends, setTrends] = useState<TrendData | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [search, setSearch] = useState("");
  const [scoreFilter, setScoreFilter] = useState<number | null>(null);
  const [fetching, setFetching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"reviews" | "trends" | "issues">("trends");
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [fetchResult, setFetchResult] = useState<string | null>(null);

  const platformParam = platform === "all" ? "" : `platform=${platform}`;

  const loadReviews = useCallback(async () => {
    const params = new URLSearchParams();
    if (platform !== "all") params.set("platform", platform);
    if (search) params.set("search", search);
    if (scoreFilter) params.set("minScore", String(scoreFilter));
    if (scoreFilter) params.set("maxScore", String(scoreFilter));
    params.set("limit", "50");
    params.set("offset", String(page * 50));

    const res = await fetch(`/api/reviews?${params}`);
    const data = await res.json();
    setReviews(data.reviews);
    setTotal(data.total);
  }, [platform, search, scoreFilter, page]);

  const loadTrends = useCallback(async () => {
    const res = await fetch(`/api/trends?${platformParam}`);
    setTrends(await res.json());
  }, [platformParam]);

  const loadIssues = useCallback(async () => {
    const res = await fetch(`/api/issues?${platformParam}`);
    setIssues(await res.json());
  }, [platformParam]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadReviews(), loadTrends(), loadIssues()]);
    setLoading(false);
  }, [loadReviews, loadTrends, loadIssues]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const fetchNewReviews = async () => {
    setFetching(true);
    setFetchResult(null);
    try {
      const res = await fetch("/api/fetch", { method: "POST" });
      const data = await res.json();
      setFetchResult(`Fetched ${data.newReviews.total} new reviews (Android: ${data.newReviews.android}, iOS: ${data.newReviews.ios})`);
      await loadAll();
    } catch {
      setFetchResult("Failed to fetch reviews");
    }
    setFetching(false);
  };

  const stars = (score: number) => "★".repeat(score) + "☆".repeat(5 - score);

  const platformColor = (p: string) =>
    p === "android" ? "text-green-400" : "text-blue-400";

  const platformBg = (p: string) =>
    p === "android" ? "bg-green-500/10 border-green-500/20" : "bg-blue-500/10 border-blue-500/20";

  const scoreColor = (score: number) => {
    if (score >= 4) return "text-green-400";
    if (score === 3) return "text-yellow-400";
    return "text-red-400";
  };

  const chartData = trends?.ratingOverTime || [];
  const months = [...new Set(chartData.map((d) => d.date))].sort();

  return (
    <div className="min-h-screen bg-[#0f0f13] text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">StudyFetch Reviews</h1>
            <p className="text-zinc-500 text-sm mt-1">
              {total} reviews tracked
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={fetchNewReviews}
              disabled={fetching}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
            >
              {fetching ? "Fetching..." : "Fetch New Reviews"}
            </button>
          </div>
        </div>
        {fetchResult && (
          <div className="max-w-7xl mx-auto mt-2">
            <p className="text-sm text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-lg px-3 py-2">
              {fetchResult}
            </p>
          </div>
        )}
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Platform Toggle + Filters */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex bg-zinc-800/50 rounded-lg p-1">
            {(["all", "android", "ios"] as Platform[]).map((p) => (
              <button
                key={p}
                onClick={() => { setPlatform(p); setPage(0); }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  platform === p
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {p === "all" ? "All" : p === "android" ? "Android" : "iOS"}
              </button>
            ))}
          </div>

          <div className="flex bg-zinc-800/50 rounded-lg p-1">
            {(["trends", "issues", "reviews"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
                  activeTab === tab
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "reviews" && (
            <>
              <input
                type="text"
                placeholder="Search reviews..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                className="bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder-zinc-500 w-64"
              />
              <select
                value={scoreFilter || ""}
                onChange={(e) => { setScoreFilter(e.target.value ? Number(e.target.value) : null); setPage(0); }}
                className="bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200"
              >
                <option value="">All ratings</option>
                {[1, 2, 3, 4, 5].map((s) => (
                  <option key={s} value={s}>{s} star{s > 1 ? "s" : ""}</option>
                ))}
              </select>
            </>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-zinc-500">Loading...</div>
          </div>
        ) : (
          <>
            {/* TRENDS TAB */}
            {activeTab === "trends" && trends && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {trends.volumeByPlatform.map((v) => (
                    <div key={v.platform} className={`rounded-xl border p-4 ${platformBg(v.platform)}`}>
                      <p className="text-xs uppercase tracking-wider text-zinc-400">{v.platform} Reviews</p>
                      <p className="text-3xl font-bold mt-1">{v.count}</p>
                    </div>
                  ))}
                  {trends.ratingDistribution.length > 0 && (() => {
                    const allScores = trends.ratingDistribution;
                    const totalCount = allScores.reduce((s, d) => s + d.count, 0);
                    const weightedSum = allScores.reduce((s, d) => s + d.score * d.count, 0);
                    const avgAll = totalCount > 0 ? (weightedSum / totalCount).toFixed(2) : "N/A";
                    return (
                      <div className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-4">
                        <p className="text-xs uppercase tracking-wider text-zinc-400">Avg Rating</p>
                        <p className={`text-3xl font-bold mt-1 ${scoreColor(Number(avgAll))}`}>{avgAll}</p>
                      </div>
                    );
                  })()}
                  <div className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-4">
                    <p className="text-xs uppercase tracking-wider text-zinc-400">Issues Found</p>
                    <p className="text-3xl font-bold mt-1 text-red-400">{issues.length}</p>
                  </div>
                </div>

                {/* Rating Over Time */}
                <div className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-6">
                  <h2 className="text-lg font-semibold mb-4">Rating Over Time</h2>
                  {months.length === 0 ? (
                    <p className="text-zinc-500">No data yet. Fetch reviews first.</p>
                  ) : (
                    <div className="space-y-2">
                      {months.map((month) => {
                        const android = chartData.find((d) => d.date === month && d.platform === "android");
                        const ios = chartData.find((d) => d.date === month && d.platform === "ios");
                        return (
                          <div key={month} className="flex items-center gap-3 text-sm">
                            <span className="w-20 text-zinc-400 shrink-0">{month}</span>
                            <div className="flex-1 flex items-center gap-2">
                              {android && (
                                <div className="flex items-center gap-1">
                                  <div
                                    className="h-4 bg-green-500/60 rounded"
                                    style={{ width: `${(android.avg_score / 5) * 100}%`, minWidth: "20px", maxWidth: "200px" }}
                                  />
                                  <span className="text-green-400 text-xs w-8">{android.avg_score}</span>
                                  <span className="text-zinc-600 text-xs">({android.count})</span>
                                </div>
                              )}
                              {ios && (
                                <div className="flex items-center gap-1">
                                  <div
                                    className="h-4 bg-blue-500/60 rounded"
                                    style={{ width: `${(ios.avg_score / 5) * 100}%`, minWidth: "20px", maxWidth: "200px" }}
                                  />
                                  <span className="text-blue-400 text-xs w-8">{ios.avg_score}</span>
                                  <span className="text-zinc-600 text-xs">({ios.count})</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      <div className="flex gap-4 mt-3 text-xs text-zinc-500">
                        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500/60 rounded" /> Android</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-500/60 rounded" /> iOS</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Rating Distribution */}
                <div className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-6">
                  <h2 className="text-lg font-semibold mb-4">Rating Distribution</h2>
                  <div className="space-y-3">
                    {[5, 4, 3, 2, 1].map((score) => {
                      const androidCount = trends.ratingDistribution.find((d) => d.score === score && d.platform === "android")?.count || 0;
                      const iosCount = trends.ratingDistribution.find((d) => d.score === score && d.platform === "ios")?.count || 0;
                      const totalForScore = androidCount + iosCount;
                      const maxCount = Math.max(...trends.ratingDistribution.map((d) => d.count), 1);
                      return (
                        <div key={score} className="flex items-center gap-3">
                          <span className={`text-sm w-16 ${scoreColor(score)}`}>{stars(score).slice(0, score)}</span>
                          <div className="flex-1 flex gap-1 h-6">
                            <div
                              className="bg-green-500/50 rounded-l transition-all"
                              style={{ width: `${(androidCount / maxCount) * 100}%` }}
                            />
                            <div
                              className="bg-blue-500/50 rounded-r transition-all"
                              style={{ width: `${(iosCount / maxCount) * 100}%` }}
                            />
                          </div>
                          <span className="text-zinc-400 text-sm w-16 text-right">{totalForScore}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ISSUES TAB */}
            {activeTab === "issues" && (
              <div className="space-y-4">
                {issues.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500">
                    No issues detected. Fetch reviews first or adjust platform filter.
                  </div>
                ) : (
                  issues.map((issue) => (
                    <div
                      key={issue.keyword}
                      className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 overflow-hidden"
                    >
                      <button
                        onClick={() => setExpandedIssue(expandedIssue === issue.keyword ? null : issue.keyword)}
                        className="w-full text-left p-4 flex items-center justify-between hover:bg-zinc-800/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <span className="text-lg font-semibold capitalize">&ldquo;{issue.keyword}&rdquo;</span>
                          <span className={`text-sm px-2 py-0.5 rounded-full ${
                            issue.avgScore <= 1.5 ? "bg-red-500/20 text-red-400" :
                            issue.avgScore <= 2.5 ? "bg-orange-500/20 text-orange-400" :
                            "bg-yellow-500/20 text-yellow-400"
                          }`}>
                            avg {issue.avgScore}★
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-zinc-400">{issue.count} reviews</span>
                          <span className="text-zinc-500">{expandedIssue === issue.keyword ? "▲" : "▼"}</span>
                        </div>
                      </button>
                      {expandedIssue === issue.keyword && (
                        <div className="border-t border-zinc-700/50 p-4 space-y-3 max-h-96 overflow-y-auto">
                          {issue.reviews.map((r) => (
                            <div key={r.id} className="flex gap-3 text-sm">
                              <div className="shrink-0">
                                <span className={`text-xs px-1.5 py-0.5 rounded border ${platformBg(r.platform)} ${platformColor(r.platform)}`}>
                                  {r.platform === "android" ? "AND" : "iOS"}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={scoreColor(r.score)}>{stars(r.score)}</span>
                                  <span className="text-zinc-500">{new Date(r.date).toLocaleDateString()}</span>
                                  <span className="text-zinc-600">by {r.author}</span>
                                </div>
                                {r.title && <p className="font-medium text-zinc-200">{r.title}</p>}
                                <p className="text-zinc-400 line-clamp-3">{r.text}</p>
                                <a
                                  href={r.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-violet-400 hover:text-violet-300 text-xs mt-1 inline-block"
                                >
                                  View original →
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* REVIEWS TAB */}
            {activeTab === "reviews" && (
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500">
                    No reviews found. Try fetching or adjusting filters.
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {reviews.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-4"
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`text-xs px-2 py-0.5 rounded border ${platformBg(r.platform)} ${platformColor(r.platform)}`}>
                              {r.platform === "android" ? "Android" : "iOS"}
                            </span>
                            <span className={`text-sm ${scoreColor(r.score)}`}>{stars(r.score)}</span>
                            <span className="text-zinc-500 text-sm">{new Date(r.date).toLocaleDateString()}</span>
                            <span className="text-zinc-600 text-sm">{r.author}</span>
                            {r.version && <span className="text-zinc-600 text-xs">v{r.version}</span>}
                            {r.thumbs_up > 0 && <span className="text-zinc-500 text-xs">+{r.thumbs_up}</span>}
                          </div>
                          {r.title && <p className="font-medium text-zinc-200 mb-1">{r.title}</p>}
                          <p className="text-zinc-400 text-sm">{r.text}</p>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-violet-400 hover:text-violet-300 text-xs mt-2 inline-block"
                          >
                            View original →
                          </a>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between pt-4">
                      <p className="text-sm text-zinc-500">
                        Showing {page * 50 + 1}–{Math.min((page + 1) * 50, total)} of {total}
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setPage(Math.max(0, page - 1))}
                          disabled={page === 0}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 rounded-lg text-sm"
                        >
                          ← Prev
                        </button>
                        <button
                          onClick={() => setPage(page + 1)}
                          disabled={(page + 1) * 50 >= total}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 rounded-lg text-sm"
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
