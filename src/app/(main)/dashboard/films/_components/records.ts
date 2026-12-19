import { z } from "zod";

export const FILM_STATUSES = ["watchlist", "watching", "watched"] as const;
export type FilmStatus = (typeof FILM_STATUSES)[number];

export const MEDIA_TYPES = ["movie", "series", "documentary", "anime"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const RATING_OPTIONS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5] as const;

export const STATUS_LABELS: Record<FilmStatus, string> = {
  watchlist: "Watchlist",
  watching: "Watching",
  watched: "Watched",
};

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  movie: "Movie",
  series: "Series",
  documentary: "Documentary",
  anime: "Anime",
};

export type FilmRecord = {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  title: string;
  media_type: MediaType;
  director: string;
  release_year: number | null;
  genres: string[];
  poster_url: string;
  status: FilmStatus;
  rating: number | null;
  liked: boolean;
  rewatch: boolean;
  watched_on: string | null;
  review: string;
};

export function isValidPosterUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const filmInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(200, "Use 200 characters or fewer."),
  media_type: z.enum(MEDIA_TYPES),
  director: z.string().trim().max(120, "Use 120 characters or fewer."),
  release_year: z
    .number()
    .int()
    .min(1888, "Enter a year from 1888 onward.")
    .max(2100, "Enter a valid year.")
    .nullable(),
  genres: z.array(z.string().trim().min(1).max(32)).max(8),
  poster_url: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer.")
    .refine(isValidPosterUrl, "Enter a valid http:// or https:// image URL."),
  status: z.enum(FILM_STATUSES),
  rating: z
    .number()
    .min(0.5)
    .max(5)
    .refine((value) => Number.isInteger(value * 2), "Use half-star increments.")
    .nullable(),
  liked: z.boolean(),
  rewatch: z.boolean(),
  watched_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.")
    .nullable(),
  review: z.string().trim().max(5000, "Use 5000 characters or fewer."),
});

export type FilmInput = z.infer<typeof filmInputSchema>;

export function parseGenres(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const piece of raw.split(",")) {
    const clean = piece.trim().slice(0, 32);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= 8) break;
  }
  return result;
}

export function formatStars(rating: number | null): string {
  if (rating === null) return "";
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? "½" : "";
  return `${"★".repeat(full)}${half}`;
}

export function formatWatchedDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatMonthHeading(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Unknown date";
  return parsed.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
