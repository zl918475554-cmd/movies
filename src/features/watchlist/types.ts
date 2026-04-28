import type { MovieSummary } from "@/features/movies/types";

export type WatchlistItem = Pick<
  MovieSummary,
  | "id"
  | "title"
  | "posterPath"
  | "backdropPath"
  | "releaseDate"
  | "voteAverage"
  | "overview"
> & {
  addedAt: string;
};

export type WatchlistSort = "added_desc" | "added_asc";

export type LotteryStatus = "idle" | "spinning" | "done";
export type LotteryResult = WatchlistItem | null;

export type TemplateType = "quick" | "custom";

export type LotteryTemplate = {
  id: string;
  type: TemplateType;
  title: string;
  options: string[];
  createdAt: string;
  updatedAt: string;
};

export type LotteryRecord = {
  id: string;
  templateId: string;
  templateType: TemplateType;
  templateTitle: string;
  templateOptions: string[];
  winner: string;
  spunAt: string;
};

export type TemplateStatistics = {
  templateId: string;
  templateType: TemplateType;
  templateTitle: string;
  templateOptions: string[];
  totalSpins: number;
  optionCounts: Record<string, number>;
  lastSpunAt: string | null;
};

export type ChartType = "bar" | "pie" | "line";
