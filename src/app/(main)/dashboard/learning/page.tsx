import Link from "next/link";

import { BookOpen, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

import { version } from "../_components/personal-records";
import { readNotes } from "../notes/_components/records";
import { saveLearning } from "./_components/actions";
import { kinds, readLearning } from "./_components/records";

export const metadata: Metadata = { title: "Learning | My Vault" };
type Params = { edit?: string; q?: string; filter?: string; error?: string };
const path = "/dashboard/learning";

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, rows, notes] = await Promise.all([searchParams, readLearning(), readNotes()]);
  if (!rows || !notes) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Could not load learning records or notes.</AlertDescription>
      </Alert>
    );
  }
  const titles = new Map(notes.map((note) => [note.id, note.title]));
  const current = rows.find((item) => item.id === params.edit);
  const editing = current || params.edit === "new";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const matches = rows
    .filter((item) => {
      if (params.filter === "Completed" && item.progress < 100) return false;
      if (params.filter === "Open" && item.progress === 100) return false;
      if (params.filter && !["Completed", "Open", item.kind].includes(params.filter)) return false;
      return [item.title, item.next_step, titles.get(item.note_id ?? "")].some((s) =>
        s?.toLowerCase().includes(q.toLowerCase()),
      );
    })
    .sort(
      (a, b) => Number(a.progress === 100) - Number(b.progress === 100) || b.updated_at.localeCompare(a.updated_at),
    );

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <BookOpen className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Personal library</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Learning</h1>
          </div>
        </div>
        {!editing && (
          <Button asChild>
            <Link href="?edit=new">Add item</Link>
          </Button>
        )}
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "input"
              ? "Enter a title and progress from 0 to 100."
              : "Refresh and check the item and its linked note."}
          </AlertDescription>
        </Alert>
      )}
      {editing ? (
        <Card className="vault-editor">
          <CardHeader>
            <CardTitle>{current ? "Edit learning item" : "New learning item"}</CardTitle>
            <CardDescription>Set progress to 100% when you finish.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={saveLearning.bind(null, current ? version(current) : null)}>
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="title">Title</FieldLabel>
                  <Input name="title" id="title" required maxLength={180} defaultValue={current?.title} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="kind">Type</FieldLabel>
                  <NativeSelect id="kind" name="kind" className="w-full" defaultValue={current?.kind}>
                    {kinds.map((kind) => (
                      <NativeSelectOption key={kind}>{kind}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="progress">Progress (%)</FieldLabel>
                  <Input
                    id="progress"
                    name="progress"
                    type="number"
                    min={0}
                    max={100}
                    required
                    defaultValue={current?.progress ?? 0}
                  />
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor="note_id">Linked note</FieldLabel>
                  <NativeSelect id="note_id" name="note_id" className="w-full" defaultValue={current?.note_id ?? ""}>
                    <NativeSelectOption value="">None</NativeSelectOption>
                    {notes.map((note) => (
                      <NativeSelectOption key={note.id} value={note.id}>
                        {note.title}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field className="col-span-full">
                  <FieldLabel htmlFor="next_step">Next step</FieldLabel>
                  <Textarea name="next_step" id="next_step" maxLength={1000} defaultValue={current?.next_step} />
                </Field>
                <Field orientation="horizontal" className="col-span-full flex-wrap">
                  <Button type="submit">Save item</Button>
                  <Button asChild variant="outline">
                    <Link href={path}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete item</summary>
                      <p>The linked note stays in Notes.</p>
                      <Button type="submit" variant="destructive" name="action" value="delete" formNoValidate>
                        Confirm deletion
                      </Button>
                    </details>
                  )}
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="vault-panel">
            <div className="flex min-w-0 flex-col gap-4">
              <form className="vault-toolbar" action={path}>
                <FieldGroup className="flex-row flex-wrap items-center gap-2">
                  <Field className="min-w-36 flex-1">
                    <Input
                      type="search"
                      name="q"
                      aria-label="Search learning"
                      placeholder="Search titles, steps and notes"
                      defaultValue={q}
                    />
                  </Field>
                  <NativeSelect name="filter" aria-label="Filter learning" defaultValue={params.filter}>
                    <NativeSelectOption value="">All items ({rows.length})</NativeSelectOption>
                    <NativeSelectOption value="Open">Unfinished</NativeSelectOption>
                    <NativeSelectOption value="Completed">Completed</NativeSelectOption>
                    {kinds.map((kind) => (
                      <NativeSelectOption key={kind}>{kind}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <Button type="submit" variant="outline">
                    Apply
                  </Button>
                </FieldGroup>
              </form>
              {!matches.length && (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <BookOpen />
                    </EmptyMedia>
                    <EmptyTitle>{rows.length ? "No matching items" : "What would you like to learn?"}</EmptyTitle>
                    <EmptyDescription>
                      {rows.length ? (
                        <Link href={path}>Clear filters</Link>
                      ) : (
                        "Add a book, course or skill to start tracking progress."
                      )}
                    </EmptyDescription>
                  </EmptyHeader>
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/dashboard/learning?edit=new">
                      <Plus data-icon="inline-start" />
                      Add a title
                    </Link>
                  </Button>
                </Empty>
              )}
              <div className="flex flex-col gap-3">
                {matches.map((item) => (
                  <Card
                    key={item.id}
                    className="vault-lift grid min-w-0 items-center wrap-anywhere md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:py-4"
                  >
                    <CardHeader>
                      <CardDescription>
                        {item.kind} / {item.progress === 100 ? "Completed" : item.progress + "%"}
                      </CardDescription>
                      <CardTitle>{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                      <Progress value={item.progress} aria-label={item.title} />
                      {item.progress < 100 && item.next_step && <p className="whitespace-pre-wrap">{item.next_step}</p>}
                      {item.note_id && (
                        <Link className="underline" href={"/dashboard/notes#note-" + item.note_id}>
                          {titles.get(item.note_id)}
                        </Link>
                      )}
                    </CardContent>
                    <CardFooter className="md:border-none md:bg-transparent md:py-0">
                      <Button asChild size="sm" variant="outline">
                        <Link href={"?edit=" + item.id}>Update progress</Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
            <aside className="flex flex-col gap-4">
              <Card className="vault-feature">
                <CardHeader>
                  <BookOpen className="mb-3 size-7" />
                  <CardTitle>Library progress</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p>
                    <strong className="text-3xl">{rows.filter((item) => item.progress === 100).length}</strong> of{" "}
                    {rows.length} finished
                  </p>
                  <Progress
                    aria-label="Library completion"
                    value={rows.length ? (100 * rows.filter((item) => item.progress === 100).length) / rows.length : 0}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Collections</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col divide-y">
                  {kinds.map((kind) => (
                    <Link
                      key={kind}
                      href={"?filter=" + kind}
                      className="flex items-center justify-between gap-2 py-3 text-sm hover:underline"
                    >
                      {kind}s <span className="tabular-nums">{rows.filter((item) => item.kind === kind).length}</span>
                    </Link>
                  ))}
                  <Link href="/dashboard/notes" className="pt-3 text-sm font-medium text-primary">
                    Open notes
                  </Link>
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
