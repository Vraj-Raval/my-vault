"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Bookmark,
  Check,
  Clapperboard,
  Eye,
  Grid2X2,
  Heart,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat2,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { deleteFilm, markFilmWatched, readFilms, saveFilm, toggleFilmLike } from "./_components/actions";
import {
  FILM_STATUSES,
  type FilmRecord,
  type FilmStatus,
  formatMonthHeading,
  formatStars,
  formatWatchedDate,
  MEDIA_TYPE_LABELS,
  MEDIA_TYPES,
  type MediaType,
  parseGenres,
  RATING_OPTIONS,
  STATUS_LABELS,
  todayIsoDate,
} from "./_components/records";

type TabValue = "all" | "watched" | "watchlist" | "diary" | "likes";
type SortValue = "updated" | "rating" | "watched" | "year" | "title";
type ViewMode = "grid" | "list";

type FormState = {
  title: string;
  media_type: MediaType;
  status: FilmStatus;
  director: string;
  release_year: string;
  genres: string;
  poster_url: string;
  rating: string;
  watched_on: string;
  liked: boolean;
  rewatch: boolean;
  review: string;
};

function createEmptyForm(defaultStatus: FilmStatus = "watchlist"): FormState {
  return {
    title: "",
    media_type: "movie",
    status: defaultStatus,
    director: "",
    release_year: "",
    genres: "",
    poster_url: "",
    rating: "none",
    watched_on: defaultStatus === "watched" ? todayIsoDate() : "",
    liked: false,
    rewatch: false,
    review: "",
  };
}

function filmToForm(film: FilmRecord): FormState {
  return {
    title: film.title,
    media_type: film.media_type,
    status: film.status,
    director: film.director,
    release_year: film.release_year ? String(film.release_year) : "",
    genres: film.genres.join(", "),
    poster_url: film.poster_url,
    rating: film.rating !== null ? String(film.rating) : "none",
    watched_on: film.watched_on ?? "",
    liked: film.liked,
    rewatch: film.rewatch,
    review: film.review,
  };
}

export default function Page() {
  const [films, setFilms] = useState<FilmRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [migrationMissing, setMigrationMissing] = useState(false);

  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | MediaType>("all");
  const [sort, setSort] = useState<SortValue>("updated");
  const [view, setView] = useState<ViewMode>("grid");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingFilm, setEditingFilm] = useState<FilmRecord | null>(null);
  const [form, setForm] = useState<FormState>(() => createEmptyForm("watchlist"));
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [detailFilm, setDetailFilm] = useState<FilmRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FilmRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFilms = useCallback(async () => {
    setLoading(true);
    setError("");
    setMigrationMissing(false);
    try {
      const result = await readFilms();
      if (!result.ok) {
        setError(result.error);
        setMigrationMissing(Boolean(result.migrationMissing));
        return;
      }
      setFilms(result.data);
    } catch {
      setError("Could not load your films. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFilms();
  }, [loadFilms]);

  const stats = useMemo(() => {
    const currentYear = String(new Date().getFullYear());
    const watched = films.filter((film) => film.status === "watched");
    const watchlist = films.filter((film) => film.status === "watchlist");
    const watching = films.filter((film) => film.status === "watching");
    const likes = films.filter((film) => film.liked);
    const thisYear = watched.filter((film) => film.watched_on?.startsWith(currentYear));
    const rated = films.filter((film) => film.rating !== null);
    const avgRating = rated.length > 0 ? rated.reduce((sum, film) => sum + (film.rating ?? 0), 0) / rated.length : null;
    return {
      total: films.length,
      watchedCount: watched.length,
      watchlistCount: watchlist.length,
      watchingCount: watching.length,
      likesCount: likes.length,
      thisYearCount: thisYear.length,
      avgRating,
    };
  }, [films]);

  const filteredFilms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = films.filter((film) => {
      if (tab === "watched" && film.status !== "watched") return false;
      if (tab === "watchlist" && film.status !== "watchlist") return false;
      if (tab === "likes" && !film.liked) return false;
      if (tab === "diary" && film.status !== "watched") return false;
      if (typeFilter !== "all" && film.media_type !== typeFilter) return false;
      if (!q) return true;
      return [film.title, film.director, film.review, ...film.genres].some((field) => field.toLowerCase().includes(q));
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sort) {
        case "rating":
          return (b.rating ?? -1) - (a.rating ?? -1) || b.updated_at.localeCompare(a.updated_at);
        case "watched":
          return (b.watched_on ?? "").localeCompare(a.watched_on ?? "") || b.updated_at.localeCompare(a.updated_at);
        case "year":
          return (b.release_year ?? 0) - (a.release_year ?? 0) || a.title.localeCompare(b.title);
        case "title":
          return a.title.localeCompare(b.title);
        default:
          return b.updated_at.localeCompare(a.updated_at);
      }
    });
    return sorted;
  }, [films, search, sort, tab, typeFilter]);

  const diaryGroups = useMemo(() => {
    const diaryEntries = [...filteredFilms].sort(
      (a, b) => (b.watched_on ?? "").localeCompare(a.watched_on ?? "") || b.updated_at.localeCompare(a.updated_at),
    );
    const groups = new Map<string, { label: string; items: FilmRecord[] }>();
    for (const film of diaryEntries) {
      const key = film.watched_on ? film.watched_on.slice(0, 7) : "undated";
      const label = film.watched_on ? formatMonthHeading(film.watched_on) : "No watch date";
      const existing = groups.get(key) ?? { label, items: [] };
      existing.items.push(film);
      groups.set(key, existing);
    }
    return Array.from(groups.entries());
  }, [filteredFilms]);

  const openCreateDialog = (defaultStatus?: FilmStatus) => {
    const status = defaultStatus ?? (tab === "watched" || tab === "diary" ? "watched" : "watchlist");
    setEditingFilm(null);
    setForm(createEmptyForm(status));
    setFormError("");
    setEditorOpen(true);
  };

  const openEditDialog = (film: FilmRecord) => {
    setDetailFilm(null);
    setEditingFilm(film);
    setForm(filmToForm(film));
    setFormError("");
    setEditorOpen(true);
  };

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const yearText = form.release_year.trim();
    const parsedYear = yearText ? Number(yearText) : null;
    if (yearText && (!Number.isInteger(parsedYear) || (parsedYear ?? 0) < 1888 || (parsedYear ?? 0) > 2100)) {
      setFormError("Enter a valid release year between 1888 and 2100.");
      return;
    }

    const payload = {
      title: form.title,
      media_type: form.media_type,
      status: form.status,
      director: form.director,
      release_year: parsedYear,
      genres: parseGenres(form.genres),
      poster_url: form.poster_url.trim(),
      rating: form.rating === "none" ? null : Number(form.rating),
      watched_on: form.watched_on ? form.watched_on : null,
      liked: form.liked,
      rewatch: form.rewatch,
      review: form.review,
    };

    setSaving(true);
    try {
      const result = await saveFilm(editingFilm?.id ?? null, payload);
      if (!result.ok) {
        setFormError(result.error);
        if (result.migrationMissing) setMigrationMissing(true);
        return;
      }
      setFilms((prev) => {
        if (editingFilm) return prev.map((item) => (item.id === result.data.id ? result.data : item));
        return [result.data, ...prev];
      });
      setEditorOpen(false);
      toast.success(editingFilm ? "Film updated." : "Film saved.");
    } catch {
      setFormError("Could not save film. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleLike(film: FilmRecord) {
    const nextLiked = !film.liked;
    setFilms((prev) => prev.map((item) => (item.id === film.id ? { ...item, liked: nextLiked } : item)));
    setDetailFilm((prev) => (prev && prev.id === film.id ? { ...prev, liked: nextLiked } : prev));
    const result = await toggleFilmLike(film.id, nextLiked);
    if (!result.ok) {
      setFilms((prev) => prev.map((item) => (item.id === film.id ? { ...item, liked: film.liked } : item)));
      setDetailFilm((prev) => (prev && prev.id === film.id ? { ...prev, liked: film.liked } : prev));
      toast.error(result.error);
    }
  }

  async function handleMarkWatched(film: FilmRecord) {
    const result = await markFilmWatched(film.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setFilms((prev) =>
      prev.map((item) =>
        item.id === film.id ? { ...item, status: "watched", watched_on: result.data.watched_on } : item,
      ),
    );
    setDetailFilm((prev) =>
      prev && prev.id === film.id ? { ...prev, status: "watched", watched_on: result.data.watched_on } : prev,
    );
    toast.success(`Marked "${film.title}" as watched.`);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteFilm(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setFilms((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDetailFilm((prev) => (prev && prev.id === deleteTarget.id ? null : prev));
      toast.success(`Removed "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch {
      toast.error("Could not delete film. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  const renderPoster = (film: FilmRecord, compact = false) => (
    <AspectRatio ratio={2 / 3} className="overflow-hidden rounded-lg border bg-muted">
      {film.poster_url ? (
        <img src={film.poster_url} alt={`${film.title} poster`} className="size-full object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 bg-linear-to-br from-primary/15 via-muted to-accent p-3 text-center">
          <Clapperboard className={compact ? "size-5 text-primary" : "size-7 text-primary"} aria-hidden />
          {!compact && (
            <div className="flex flex-col gap-0.5">
              <span className="line-clamp-3 font-semibold text-xs leading-snug">{film.title}</span>
              {film.release_year && (
                <span className="text-muted-foreground text-xs tabular-nums">{film.release_year}</span>
              )}
            </div>
          )}
        </div>
      )}
    </AspectRatio>
  );

  const renderFilmActions = (film: FilmRecord) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${film.title}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => setDetailFilm(film)}>
            <Eye />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openEditDialog(film)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          {film.status !== "watched" && (
            <DropdownMenuItem onSelect={() => void handleMarkWatched(film)}>
              <Check />
              Mark watched
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => void handleToggleLike(film)}>
            <Heart />
            {film.liked ? "Remove like" : "Like"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget(film)}>
          <Trash2 />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <section className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Clapperboard className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Letterboxd log</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Films &amp; Watchlist</h1>
          </div>
        </div>
        <Button type="button" size="sm" onClick={() => openCreateDialog()}>
          <Plus data-icon="inline-start" />
          Log film
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Card className="vault-feature col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clapperboard className="size-4" aria-hidden />
              Watched
            </CardTitle>
            <CardAction>
              <span className="font-semibold text-sm tabular-nums">
                {stats.avgRating !== null ? `★ ${stats.avgRating.toFixed(1)}` : "—"}
              </span>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <span className="font-semibold text-3xl leading-none tracking-tight tabular-nums">
              {stats.watchedCount}
            </span>
            <p className="text-xs opacity-85">{stats.thisYearCount} logged this year</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bookmark className="size-4 text-primary" aria-hidden />
              Watchlist
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <span className="font-semibold text-3xl leading-none tracking-tight tabular-nums">
              {stats.watchlistCount}
            </span>
            <p className="text-muted-foreground text-xs">Queued to watch</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Eye className="size-4 text-sky-600" aria-hidden />
              Watching
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <span className="font-semibold text-3xl leading-none tracking-tight tabular-nums">
              {stats.watchingCount}
            </span>
            <p className="text-muted-foreground text-xs">In progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Heart className="size-4 text-rose-500" aria-hidden />
              Liked
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <span className="font-semibold text-3xl leading-none tracking-tight tabular-nums">{stats.likesCount}</span>
            <p className="text-muted-foreground text-xs">Personal favorites</p>
          </CardContent>
        </Card>
      </div>

      {migrationMissing && (
        <Alert variant="destructive">
          <AlertTitle>Database migration needed</AlertTitle>
          <AlertDescription>
            Apply <code>supabase/migrations/20261219050000_films.sql</code> to your Supabase project (e.g.{" "}
            <code>npx supabase db push --remote</code>) and refresh this page.
          </AlertDescription>
        </Alert>
      )}

      {error && !migrationMissing && (
        <Alert variant="destructive">
          <AlertTitle>Could not load films</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="touch-pan-x scrollbar-none overflow-x-auto overscroll-x-contain">
            <TabsList>
              <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
              <TabsTrigger value="watched">Watched ({stats.watchedCount})</TabsTrigger>
              <TabsTrigger value="watchlist">Watchlist ({stats.watchlistCount})</TabsTrigger>
              <TabsTrigger value="diary">Diary</TabsTrigger>
              <TabsTrigger value="likes">Likes ({stats.likesCount})</TabsTrigger>
            </TabsList>
          </div>
        </div>

        <div className="vault-toolbar flex flex-wrap items-center justify-between gap-3">
          <InputGroup className="w-full sm:w-64">
            <InputGroupAddon align="inline-start">
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search title, director, genre…"
              aria-label="Search films"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as "all" | MediaType)}>
              <SelectTrigger size="sm" className="w-36" aria-label="Filter by type">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All types</SelectItem>
                  {MEDIA_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {MEDIA_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {tab !== "diary" && (
              <Select value={sort} onValueChange={(value) => setSort(value as SortValue)}>
                <SelectTrigger size="sm" className="w-40" aria-label="Sort films">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="updated">Recently updated</SelectItem>
                    <SelectItem value="rating">Highest rated</SelectItem>
                    <SelectItem value="watched">Watch date</SelectItem>
                    <SelectItem value="year">Release year</SelectItem>
                    <SelectItem value="title">Title (A–Z)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}

            {tab !== "diary" && (
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={0}
                value={view}
                aria-label="View mode"
                onValueChange={(value) => {
                  if (value === "grid" || value === "list") setView(value);
                }}
              >
                <ToggleGroupItem value="grid" aria-label="Poster grid view">
                  <Grid2X2 />
                </ToggleGroupItem>
                <ToggleGroupItem value="list" aria-label="List view">
                  <List />
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </div>
        </div>

        {(["all", "watched", "watchlist", "likes"] as const).map((currentTab) => (
          <TabsContent key={currentTab} value={currentTab} className="mt-0">
            {loading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {["a", "b", "c", "d", "e"].map((key) => (
                  <div key={key} className="flex flex-col gap-2">
                    <Skeleton className="aspect-[2/3] w-full rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : filteredFilms.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Clapperboard />
                  </EmptyMedia>
                  <EmptyTitle>
                    {search.trim() || typeFilter !== "all"
                      ? "No matching films"
                      : currentTab === "watchlist"
                        ? "Your watchlist is empty"
                        : currentTab === "likes"
                          ? "No liked films yet"
                          : "No films logged yet"}
                  </EmptyTitle>
                  <EmptyDescription>
                    {search.trim() || typeFilter !== "all"
                      ? "Try adjusting your search or filter."
                      : "Add movies, series, documentaries, or anime with ratings, reviews, and watch dates."}
                  </EmptyDescription>
                </EmptyHeader>
                {!search.trim() && typeFilter === "all" && (
                  <EmptyContent className="flex-row justify-center">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openCreateDialog(currentTab === "watched" ? "watched" : "watchlist")}
                    >
                      <Plus data-icon="inline-start" />
                      {currentTab === "watchlist" ? "Add to watchlist" : "Log a film"}
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredFilms.map((film) => (
                  <Card key={film.id} className="vault-lift flex flex-col gap-0 overflow-hidden p-0">
                    <button
                      type="button"
                      onClick={() => setDetailFilm(film)}
                      className="block p-2 pb-0 text-left focus-visible:outline-none"
                    >
                      {renderPoster(film)}
                    </button>
                    <CardHeader className="gap-1 p-3 pb-2">
                      <div className="flex items-start justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailFilm(film)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-none"
                        >
                          <CardTitle className="truncate text-sm">{film.title}</CardTitle>
                        </button>
                        {renderFilmActions(film)}
                      </div>
                      <CardDescription className="truncate text-xs">
                        {film.release_year ? `${film.release_year} · ` : ""}
                        {MEDIA_TYPE_LABELS[film.media_type]}
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className="mt-auto flex items-center justify-between gap-2 px-3 pt-0 pb-3">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {film.rating !== null ? (
                          <span className="truncate font-medium text-amber-500 text-xs" title={`${film.rating} / 5`}>
                            {formatStars(film.rating)}
                          </span>
                        ) : (
                          <Badge variant={film.status === "watched" ? "secondary" : "outline"}>
                            {STATUS_LABELS[film.status]}
                          </Badge>
                        )}
                        {film.rewatch && (
                          <Repeat2 className="size-3.5 shrink-0 text-muted-foreground" aria-label="Rewatch" />
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {film.status !== "watched" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Mark ${film.title} watched`}
                            onClick={() => void handleMarkWatched(film)}
                          >
                            <Check />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={film.liked ? `Unlike ${film.title}` : `Like ${film.title}`}
                          onClick={() => void handleToggleLike(film)}
                        >
                          <Heart className={film.liked ? "fill-rose-500 text-rose-500" : undefined} />
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Title</TableHead>
                        <TableHead>Year</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead className="hidden md:table-cell">Watched</TableHead>
                        <TableHead className="pr-4 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredFilms.map((film) => (
                        <TableRow key={film.id}>
                          <TableCell className="max-w-xs pl-4">
                            <button
                              type="button"
                              onClick={() => setDetailFilm(film)}
                              className="flex min-w-0 items-center gap-2 font-medium hover:underline focus-visible:outline-none"
                            >
                              <span className="truncate">{film.title}</span>
                              {film.liked && <Heart className="size-3.5 shrink-0 fill-rose-500 text-rose-500" />}
                              {film.rewatch && <Repeat2 className="size-3.5 shrink-0 text-muted-foreground" />}
                            </button>
                          </TableCell>
                          <TableCell className="text-muted-foreground tabular-nums">
                            {film.release_year ?? "—"}
                          </TableCell>
                          <TableCell>{MEDIA_TYPE_LABELS[film.media_type]}</TableCell>
                          <TableCell>
                            <Badge variant={film.status === "watched" ? "secondary" : "outline"}>
                              {STATUS_LABELS[film.status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium text-amber-500 tabular-nums">
                            {film.rating !== null ? formatStars(film.rating) : "—"}
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                            {formatWatchedDate(film.watched_on) || "—"}
                          </TableCell>
                          <TableCell className="pr-4 text-right">{renderFilmActions(film)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}

        <TabsContent value="diary" className="mt-0 flex flex-col gap-5">
          {loading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : diaryGroups.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Clapperboard />
                </EmptyMedia>
                <EmptyTitle>Your diary is empty</EmptyTitle>
                <EmptyDescription>Log films as watched with a watch date to build your timeline.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent className="flex-row justify-center">
                <Button type="button" size="sm" onClick={() => openCreateDialog("watched")}>
                  <Plus data-icon="inline-start" />
                  Log watched film
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            diaryGroups.map(([key, group]) => (
              <Card key={key}>
                <CardHeader>
                  <CardTitle className="text-base">{group.label}</CardTitle>
                  <CardDescription>
                    {group.items.length} {group.items.length === 1 ? "entry" : "entries"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col divide-y p-0">
                  {group.items.map((film) => (
                    <div key={film.id} className="flex items-center gap-4 px-4 py-3">
                      <div className="w-12 shrink-0 text-center tabular-nums">
                        <p className="font-semibold text-lg leading-none">
                          {film.watched_on ? film.watched_on.slice(8, 10) : "—"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailFilm(film)}
                        className="w-10 shrink-0 focus-visible:outline-none"
                      >
                        {renderPoster(film, true)}
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => setDetailFilm(film)}
                          className="flex min-w-0 flex-wrap items-center gap-2 text-left focus-visible:outline-none"
                        >
                          <span className="truncate font-semibold text-sm hover:underline">{film.title}</span>
                          {film.release_year && (
                            <span className="text-muted-foreground text-xs tabular-nums">{film.release_year}</span>
                          )}
                          {film.rewatch && (
                            <Badge variant="outline">
                              <Repeat2 />
                              Rewatch
                            </Badge>
                          )}
                        </button>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {film.rating !== null && (
                            <span className="font-medium text-amber-500">{formatStars(film.rating)}</span>
                          )}
                          {film.liked && <Heart className="size-3.5 fill-rose-500 text-rose-500" />}
                          {film.director && <span className="text-muted-foreground">{film.director}</span>}
                        </div>
                        {film.review && <p className="line-clamp-1 text-muted-foreground text-xs">{film.review}</p>}
                      </div>
                      {renderFilmActions(film)}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingFilm ? "Edit film" : "Log a film"}</DialogTitle>
            <DialogDescription>
              Track what you&apos;ve watched, save your watchlist, and rate with Letterboxd half-stars.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="film-title">Title</FieldLabel>
                <Input
                  id="film-title"
                  placeholder="Interstellar"
                  required
                  maxLength={200}
                  value={form.title}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="film-type">Type</FieldLabel>
                <Select
                  value={form.media_type}
                  onValueChange={(value) => setForm((prev) => ({ ...prev, media_type: value as MediaType }))}
                >
                  <SelectTrigger id="film-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {MEDIA_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {MEDIA_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="film-status">Status</FieldLabel>
                <Select
                  value={form.status}
                  onValueChange={(value) => {
                    const nextStatus = value as FilmStatus;
                    setForm((prev) => ({
                      ...prev,
                      status: nextStatus,
                      watched_on: nextStatus === "watched" && !prev.watched_on ? todayIsoDate() : prev.watched_on,
                    }));
                  }}
                >
                  <SelectTrigger id="film-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {FILM_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="film-director">Director / Creator</FieldLabel>
                <Input
                  id="film-director"
                  placeholder="Christopher Nolan"
                  maxLength={120}
                  value={form.director}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, director: event.target.value }))}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="film-year">Release year</FieldLabel>
                <Input
                  id="film-year"
                  type="number"
                  min={1888}
                  max={2100}
                  placeholder="2014"
                  value={form.release_year}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, release_year: event.target.value }))}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="film-rating">Rating</FieldLabel>
                <Select value={form.rating} onValueChange={(value) => setForm((prev) => ({ ...prev, rating: value }))}>
                  <SelectTrigger id="film-rating" className="w-full">
                    <SelectValue placeholder="Unrated" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">Unrated</SelectItem>
                      {RATING_OPTIONS.map((value) => (
                        <SelectItem key={value} value={String(value)}>
                          {formatStars(value)} ({value.toFixed(1)})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="film-watched-on">Watched date</FieldLabel>
                <Input
                  id="film-watched-on"
                  type="date"
                  value={form.watched_on}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, watched_on: event.target.value }))}
                />
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="film-genres">Genres</FieldLabel>
                <Input
                  id="film-genres"
                  placeholder="Sci-Fi, Drama, Adventure"
                  value={form.genres}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, genres: event.target.value }))}
                />
                <FieldDescription>Separate up to 8 genres with commas.</FieldDescription>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="film-poster">Poster URL (optional)</FieldLabel>
                <Input
                  id="film-poster"
                  type="url"
                  placeholder="https://..."
                  value={form.poster_url}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, poster_url: event.target.value }))}
                />
                <FieldDescription>Leave empty to use the clean title poster card.</FieldDescription>
              </Field>

              <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
                <FieldLabel htmlFor="film-liked" className="flex items-center gap-2">
                  <Heart className="size-4 text-rose-500" aria-hidden />
                  Liked
                </FieldLabel>
                <Switch
                  id="film-liked"
                  checked={form.liked}
                  disabled={saving}
                  onCheckedChange={(checked) => setForm((prev) => ({ ...prev, liked: checked }))}
                />
              </Field>

              <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
                <FieldLabel htmlFor="film-rewatch" className="flex items-center gap-2">
                  <Repeat2 className="size-4 text-muted-foreground" aria-hidden />
                  Rewatch
                </FieldLabel>
                <Switch
                  id="film-rewatch"
                  checked={form.rewatch}
                  disabled={saving}
                  onCheckedChange={(checked) => setForm((prev) => ({ ...prev, rewatch: checked }))}
                />
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="film-review">Review / notes</FieldLabel>
                <Textarea
                  id="film-review"
                  rows={4}
                  maxLength={5000}
                  placeholder="Write your thoughts, favorite scenes, or why it's on your watchlist…"
                  value={form.review}
                  disabled={saving}
                  onChange={(event) => setForm((prev) => ({ ...prev, review: event.target.value }))}
                />
              </Field>
            </FieldGroup>

            {formError && <FieldError>{formError}</FieldError>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Spinner data-icon="inline-start" />}
                {saving ? "Saving…" : editingFilm ? "Save changes" : "Log film"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(detailFilm)} onOpenChange={(open) => !open && setDetailFilm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {detailFilm && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-8">
                  {detailFilm.title}
                  {detailFilm.release_year ? ` (${detailFilm.release_year})` : ""}
                </DialogTitle>
                <DialogDescription>
                  {MEDIA_TYPE_LABELS[detailFilm.media_type]}
                  {detailFilm.director ? ` · Directed by ${detailFilm.director}` : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <div>{renderPoster(detailFilm)}</div>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={detailFilm.status === "watched" ? "secondary" : "outline"}>
                      {STATUS_LABELS[detailFilm.status]}
                    </Badge>
                    {detailFilm.liked && (
                      <Badge variant="secondary">
                        <Heart className="fill-rose-500 text-rose-500" />
                        Liked
                      </Badge>
                    )}
                    {detailFilm.rewatch && (
                      <Badge variant="outline">
                        <Repeat2 />
                        Rewatch
                      </Badge>
                    )}
                  </div>

                  {detailFilm.rating !== null && (
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-amber-500 text-lg leading-none">
                        {formatStars(detailFilm.rating)}
                      </span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {detailFilm.rating.toFixed(1)} / 5.0
                      </span>
                    </div>
                  )}

                  {detailFilm.watched_on && (
                    <p className="text-muted-foreground text-xs">
                      Watched on {formatWatchedDate(detailFilm.watched_on)}
                    </p>
                  )}

                  {detailFilm.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {detailFilm.genres.map((genre) => (
                        <Badge key={genre} variant="outline">
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <Separator />

                  <div className="flex flex-col gap-1">
                    <p className="vault-kicker">Review</p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                      {detailFilm.review || "No review written yet."}
                    </p>
                  </div>
                </div>
              </div>
              <DialogFooter className="flex flex-wrap justify-between gap-2 sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleToggleLike(detailFilm)}>
                    <Heart
                      data-icon="inline-start"
                      className={detailFilm.liked ? "fill-rose-500 text-rose-500" : undefined}
                    />
                    {detailFilm.liked ? "Liked" : "Like"}
                  </Button>
                  {detailFilm.status !== "watched" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleMarkWatched(detailFilm)}
                    >
                      <Check data-icon="inline-start" />
                      Mark watched
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTarget(detailFilm)}>
                    <Trash2 data-icon="inline-start" />
                    Delete
                  </Button>
                  <Button type="button" size="sm" onClick={() => openEditDialog(detailFilm)}>
                    <Pencil data-icon="inline-start" />
                    Edit
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete film?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{deleteTarget?.title ?? ""}&rdquo; and its review from your log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
            >
              {deleting && <Spinner data-icon="inline-start" />}
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
