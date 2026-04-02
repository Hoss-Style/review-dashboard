declare module "app-store-scraper" {
  const store: {
    sort: { RECENT: number; HELPFUL: number };
    reviews(opts: { id: number; sort: number; page: number }): Promise<any[]>;
  };
  export default store;
}

declare module "google-play-scraper" {
  const gplay: {
    sort: { NEWEST: number; RELEVANCE: number; RATING: number };
    reviews(opts: {
      appId: string;
      sort: number;
      num: number;
    }): Promise<{
      data: {
        id: string;
        userName: string;
        title: string;
        text: string;
        score: number;
        url: string;
        date: string;
        version: string;
        thumbsUp: number;
      }[];
    }>;
  };
  export default gplay;
}
