"use client";

import { useState, useTransition } from "react";

import Link from "next/link";

import { FileText } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { changeNote } from "../notes/_components/actions";
import type { Note, NoteSummary } from "../notes/_components/records";

type Group = {
  key: "project_id" | "task_id" | "event_id";
  label: string;
  items?: { id: string; name: string; url: string }[];
};
type NotesProps =
  | { notes: Note[] | null; compact?: false; groups: readonly Group[] }
  | { notes: NoteSummary[] | null; compact: true; groups?: never };

export function RecentNotesCard({ notes, compact, groups }: NotesProps) {
  const [editing, setEditing] = useState<Note | null>(null);
  const [dirty, setDirty] = useState(false);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  if (!notes) {
    return (
      <Card>
        <CardContent role="alert">
          Could not load notes. <Button onClick={() => location.reload()}>Try again</Button>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card className="shadow-xs">
        <CardHeader>
          <CardTitle>Recent notes</CardTitle>
          <CardAction>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/notes">View all</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!notes.length && (
            <Link className="underline" href="/dashboard/notes">
              Add your first note
            </Link>
          )}
          {notes.map((note) => (
            <Link key={note.id} href={`/dashboard/notes#note-${note.id}`} className="flex items-center gap-3">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate font-medium">{note.title}</span>
            </Link>
          ))}
        </CardContent>
      </Card>
    );
  }

  const links = (note: Note) =>
    groups.flatMap((group) => {
      const item = group.items?.find((option) => option.id === note[group.key]);
      return item ? [{ ...item, label: group.label }] : [];
    });
  const tags = [...new Set(notes.flatMap((note) => note.tags))].sort();
  const search = query.trim().toLowerCase();
  const matches = notes.filter(
    (note) =>
      (!tag || note.tags.includes(tag)) &&
      [note.title, note.content, ...note.tags, ...links(note).map((item) => item.name)].some((text) =>
        text.toLowerCase().includes(search),
      ),
  );

  function resetEditor() {
    setEditing(null);
    setDirty(false);
    setError("");
    setFeedback("");
  }

  function submit(command: unknown, form?: HTMLFormElement) {
    setError("");
    setFeedback("");
    startTransition(async () => {
      try {
        const failure = await changeNote(command);
        if (failure) {
          setError(failure);
          return;
        }
        if (form) {
          form.reset();
          resetEditor();
          setQuery("");
        }
        setTag("");
        setFeedback(form ? "Note saved." : "Note deleted.");
      } catch {
        setError("Could not confirm the change. Copy any unsaved text before refreshing.");
      }
    });
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-5">
      <Card className="min-w-0 border-t-4 border-primary xl:col-span-2">
        <CardHeader>
          <CardTitle>{editing ? "Edit note" : "New note"}</CardTitle>
          <CardDescription>Capture an idea, meeting or journal entry.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            key={editing?.id ?? "new"}
            onChange={() => {
              setDirty(true);
              setFeedback("");
            }}
            onReset={resetEditor}
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const values = Object.fromEntries(new FormData(form));
              submit(
                editing
                  ? { action: "edit", id: editing.id, updated_at: editing.updated_at, values }
                  : { action: "create", values },
                form,
              );
            }}
          >
            <FieldGroup inert={pending} className="gap-4">
              <Field>
                <FieldLabel htmlFor="note-title">Title</FieldLabel>
                <Input
                  id="note-title"
                  name="title"
                  required
                  pattern=".*\S.*"
                  maxLength={250}
                  defaultValue={editing?.title}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="note-content">Note</FieldLabel>
                <Textarea
                  id="note-content"
                  name="content"
                  className="min-h-56 max-h-96 leading-7"
                  placeholder="Write in plain text or Markdown…"
                  maxLength={50000}
                  defaultValue={editing?.content}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="note-tags">Tags (comma-separated)</FieldLabel>
                <Input
                  id="note-tags"
                  name="tags"
                  placeholder="work, meeting"
                  maxLength={500}
                  defaultValue={editing?.tags.join(",")}
                />
              </Field>
              {groups.map(({ key, label, items }) => (
                <Field key={key}>
                  <FieldLabel htmlFor={key}>Linked {label.toLowerCase()}</FieldLabel>
                  <NativeSelect id={key} name={key} className="w-full" defaultValue={editing?.[key] ?? ""}>
                    <NativeSelectOption value="">None</NativeSelectOption>
                    {items?.map((item) => (
                      <NativeSelectOption key={item.id} value={item.id}>
                        {item.name}
                      </NativeSelectOption>
                    ))}
                    {!items && editing?.[key] && (
                      <NativeSelectOption value={editing[key] ?? ""}>Keep existing link</NativeSelectOption>
                    )}
                  </NativeSelect>
                  {!items && <p role="alert">Could not load available links.</p>}
                </Field>
              ))}
              <div className="flex gap-2">
                <Button type="submit" disabled={pending}>
                  {editing ? "Save changes" : "Add note"}
                </Button>
                {tags.length > 0 && (
                  <div className="col-span-full flex flex-wrap gap-1.5 pt-2">
                    {tags.slice(0, 8).map((value) => (
                      <Button
                        key={value}
                        size="sm"
                        className="max-w-full rounded-full"
                        variant={tag === value ? "default" : "secondary"}
                        aria-pressed={tag === value}
                        onClick={() => setTag(tag === value ? "" : value)}
                      >
                        <span className="truncate">#{value}</span>
                      </Button>
                    ))}
                  </div>
                )}
                {(editing || dirty) && (
                  <Button type="reset" variant="outline">
                    {editing ? "Cancel" : "Clear"}
                  </Button>
                )}
              </div>
            </FieldGroup>
          </form>
          <p role="status" className="mt-3 text-muted-foreground empty:hidden">
            {pending ? "Saving…" : feedback}
          </p>
          {error && (
            <p role="alert" className="mt-3 text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
      <Card className="min-w-0 xl:col-span-3">
        <CardHeader>
          <CardTitle>Notes · {matches.length}</CardTitle>
          <CardAction>
            <Button asChild variant="outline" size="sm">
              <a href="/dashboard/export" download>
                Export data
              </a>
            </Button>
          </CardAction>
          <div className="col-span-full mt-2 flex flex-wrap gap-2">
            <Input
              type="search"
              aria-label="Search notes"
              placeholder="Search notes, tags and links"
              className="min-w-36 flex-1"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <NativeSelect
              className="max-w-full"
              aria-label="Filter by tag"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
            >
              <NativeSelectOption value="">All tags</NativeSelectOption>
              {tags.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {value}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {(editing || dirty) && (
            <CardDescription>Finish or clear your draft before changing another note.</CardDescription>
          )}
        </CardHeader>
        <CardContent className="grid gap-3 2xl:grid-cols-2">
          {!matches.length && (
            <p className="text-muted-foreground">
              {notes.length ? "No matching notes." : "Your notes will appear here."}
            </p>
          )}
          {matches.map((note) => (
            <article
              key={note.id}
              id={`note-${note.id}`}
              className="vault-lift flex min-w-0 scroll-mt-24 flex-col gap-3 rounded-xl border bg-background p-4 wrap-anywhere"
            >
              <h2 className="font-semibold text-base">{note.title}</h2>
              {note.content && <p className="max-h-80 overflow-auto whitespace-pre-wrap">{note.content}</p>}
              <div className="flex flex-wrap items-center gap-2">
                {links(note).map((item) => (
                  <Link key={item.url} className="text-primary underline underline-offset-4" href={item.url}>
                    {item.label} · {item.name}
                  </Link>
                ))}
                {note.tags.map((value) => (
                  <Badge key={value} variant="secondary" className="max-w-full">
                    <span className="truncate">{value}</span>
                  </Badge>
                ))}
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-2">
                <time dateTime={note.updated_at} className="mr-auto text-muted-foreground text-xs">
                  Updated {note.updated_at.slice(0, 10)} UTC
                </time>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending || dirty || !!editing}
                  onClick={() => {
                    resetEditor();
                    setEditing(note);
                    requestAnimationFrame(() => document.getElementById("note-title")?.focus());
                  }}
                >
                  Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="ghost" disabled={pending || dirty || !!editing}>
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete note?</AlertDialogTitle>
                      <AlertDialogDescription className="wrap-anywhere">
                        “{note.title}” will be permanently deleted.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => submit({ action: "delete", id: note.id, updated_at: note.updated_at })}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </article>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
