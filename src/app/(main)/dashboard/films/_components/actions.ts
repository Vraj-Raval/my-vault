"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUserId } from "@/server/auth";

import { type FilmRecord, filmInputSchema, todayIsoDate } from "./records";

type ActionResult<T = undefined> = T extends undefined
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string; migrationMissing?: boolean };

function isMissingTableError(error: { code?: string; message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes('relation "public.films" does not exist') ||
    msg.includes("could not find the table 'public.films'")
  );
}

function normalizeFilm(row: Record<string, unknown>): FilmRecord {
  const rawRating = row.rating;
  const rating =
    typeof rawRating === "number"
      ? rawRating
      : typeof rawRating === "string" && rawRating !== ""
        ? Number(rawRating)
        : null;

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    title: String(row.title),
    media_type: row.media_type as FilmRecord["media_type"],
    director: typeof row.director === "string" ? row.director : "",
    release_year: typeof row.release_year === "number" ? row.release_year : null,
    genres: Array.isArray(row.genres) ? row.genres.map(String) : [],
    poster_url: typeof row.poster_url === "string" ? row.poster_url : "",
    status: row.status as FilmRecord["status"],
    rating: rating !== null && Number.isFinite(rating) ? rating : null,
    liked: Boolean(row.liked),
    rewatch: Boolean(row.rewatch),
    watched_on: typeof row.watched_on === "string" ? row.watched_on : null,
    review: typeof row.review === "string" ? row.review : "",
  };
}

export async function readFilms(): Promise<ActionResult<FilmRecord[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to view your films." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("films")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        migrationMissing: true,
        error: "The films table has not been applied to your Supabase database yet.",
      };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true, data: (data ?? []).map((row) => normalizeFilm(row as Record<string, unknown>)) };
}

export async function saveFilm(id: string | null, input: unknown): Promise<ActionResult<FilmRecord>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to save films." };

  if (id !== null && !z.uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid film ID." };
  }

  const parsed = filmInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the film details and try again." };
  }

  const payload = {
    ...parsed.data,
    watched_on: parsed.data.status === "watched" ? (parsed.data.watched_on ?? todayIsoDate()) : parsed.data.watched_on,
  };

  const supabase = await createClient();
  const query = id
    ? supabase.from("films").update(payload).eq("user_id", userId).eq("id", id)
    : supabase.from("films").insert({ ...payload, user_id: userId });

  const { data, error } = await query.select("*").single();
  if (error || !data) {
    if (error && isMissingTableError(error)) {
      return {
        ok: false,
        migrationMissing: true,
        error: "The films table has not been applied to your Supabase database yet.",
      };
    }
    return { ok: false, error: error?.message ?? "Could not save film." };
  }

  revalidatePath("/dashboard/films");
  return { ok: true, data: normalizeFilm(data as Record<string, unknown>) };
}

export async function deleteFilm(id: string): Promise<ActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to delete films." };
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid film ID." };

  const supabase = await createClient();
  const { error } = await supabase.from("films").delete().eq("user_id", userId).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/films");
  return { ok: true };
}

export async function toggleFilmLike(id: string, liked: boolean): Promise<ActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to update films." };
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid film ID." };

  const supabase = await createClient();
  const { error } = await supabase.from("films").update({ liked }).eq("user_id", userId).eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/films");
  return { ok: true };
}

export async function markFilmWatched(id: string): Promise<ActionResult<{ watched_on: string }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to update films." };
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid film ID." };

  const watchedOn = todayIsoDate();
  const supabase = await createClient();
  const { error } = await supabase
    .from("films")
    .update({ status: "watched", watched_on: watchedOn })
    .eq("user_id", userId)
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/films");
  return { ok: true, data: { watched_on: watchedOn } };
}
