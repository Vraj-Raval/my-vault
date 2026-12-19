import Link from "next/link";

import { BriefcaseBusiness, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { readEvents } from "../calendar/_components/events-data";
import { readTasks } from "../tasks/_components/records";
import { saveApplication } from "./_components/actions";
import { readApplications, stages } from "./_components/records";

export const metadata: Metadata = { title: "Career | My Vault" };

const path = "/dashboard/career";
type Params = { edit?: string; error?: string; q?: string; stage?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, applications, events, tasks] = await Promise.all([
    searchParams,
    readApplications(),
    readEvents(),
    readTasks(),
  ]);
  if (!applications || !events || !tasks) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Could not load {!applications ? "applications" : !events ? "interviews" : "tasks"}. Refresh to retry.
        </AlertDescription>
      </Alert>
    );
  }

  const current = applications.find((item) => item.id === params.edit);
  const editing = current || params.edit === "new";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const matches = applications.filter((item) => {
    if (params.stage && item.stage !== params.stage) return false;
    return [item.company, item.position, item.contact, item.resume, item.notes].some((value) =>
      value.toLowerCase().includes(q.toLowerCase()),
    );
  });
  const interviews = new Map(
    events.map(
      (event) =>
        [
          event.id,
          event.title + " / " + new Date(event.starts_at).toISOString().slice(0, 16).replace("T", " ") + " UTC",
        ] as const,
    ),
  );
  const followUps = new Map(
    tasks.map((task) => [task.id, task.title + (task.status === "done" ? " (completed)" : "")] as const),
  );
  const links = [
    { field: "event_id", label: "Interview", options: interviews, url: "/dashboard/calendar?event=" },
    { field: "task_id", label: "Follow-up", options: followUps, url: "/dashboard/tasks#task-" },
  ] as const;

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <BriefcaseBusiness className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Job applications</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Career</h1>
          </div>
        </div>
        {!editing && (
          <Button asChild>
            <Link href="?edit=new">Add application</Link>
          </Button>
        )}
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "input"
              ? "Check the company, role and application date."
              : "Could not save changes. Refresh to check the latest application and links."}
          </AlertDescription>
        </Alert>
      )}
      {editing ? (
        <Card className="vault-editor">
          <CardHeader>
            <CardTitle>{current ? "Edit application" : "New application"}</CardTitle>
            <CardDescription>
              Link an interview from Calendar and a follow-up from Tasks. Removing an application keeps both records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={saveApplication.bind(null, current?.id ?? null, current?.updated_at ?? null)}>
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                {(["company", "position"] as const).map((name) => (
                  <Field key={name}>
                    <FieldLabel htmlFor={name}>{name === "company" ? "Company" : "Role"}</FieldLabel>
                    <Input id={name} name={name} required maxLength={150} defaultValue={current?.[name]} />
                  </Field>
                ))}
                <Field>
                  <FieldLabel htmlFor="stage">Stage</FieldLabel>
                  <NativeSelect id="stage" name="stage" defaultValue={current?.stage} className="w-full">
                    {stages.map((stage) => (
                      <NativeSelectOption key={stage}>{stage}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="applied_on">Date applied</FieldLabel>
                  <Input id="applied_on" name="applied_on" type="date" defaultValue={current?.applied_on ?? ""} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="contact">Contact</FieldLabel>
                  <Input id="contact" name="contact" maxLength={250} defaultValue={current?.contact} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="resume">Resume version or link</FieldLabel>
                  <Input id="resume" name="resume" maxLength={1000} defaultValue={current?.resume} />
                </Field>
                {links.map(({ field, label, options }) => (
                  <Field key={field} className="min-w-0">
                    <FieldLabel htmlFor={field}>{label}</FieldLabel>
                    <NativeSelect id={field} name={field} className="w-full" defaultValue={current?.[field] ?? ""}>
                      <NativeSelectOption value="">None</NativeSelectOption>
                      {Array.from(options, ([id, text]) => (
                        <NativeSelectOption key={id} value={id}>
                          {text}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </Field>
                ))}
                <Field className="col-span-full">
                  <FieldLabel htmlFor="notes">Role details and notes</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={5000} defaultValue={current?.notes} />
                </Field>
                <Field className="col-span-full flex-wrap" orientation="horizontal">
                  <Button type="submit">Save application</Button>
                  <Button asChild variant="outline">
                    <Link href={path}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete application</summary>
                      <Button name="remove" value="yes" type="submit" variant="destructive" formNoValidate>
                        Confirm permanent deletion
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
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4 xl:grid-cols-7">
            {stages.map((stage) => {
              const count = applications.filter((item) => item.stage === stage).length;
              return (
                <Link
                  key={stage}
                  href={params.stage === stage ? "/dashboard/career" : "?stage=" + stage}
                  aria-current={params.stage === stage ? "true" : undefined}
                  className="flex flex-col gap-2 bg-card p-4 transition-colors hover:bg-accent aria-current:bg-primary aria-current:text-primary-foreground"
                >
                  <span className="text-xs font-medium">{stage}</span>
                  <strong className="text-2xl tabular-nums">{count}</strong>
                  <span className="h-1 overflow-hidden rounded-full bg-current/10">
                    <span
                      className="block h-full rounded-full bg-current"
                      style={{ width: (100 * count) / Math.max(1, applications.length) + "%" }}
                    />
                  </span>
                </Link>
              );
            })}
          </div>
          <form className="vault-toolbar" action={path}>
            <FieldGroup className="flex-row flex-wrap items-center gap-2">
              <Field className="min-w-40 flex-1">
                <Input
                  type="search"
                  name="q"
                  defaultValue={q}
                  aria-label="Search applications"
                  placeholder="Search applications"
                />
              </Field>
              <NativeSelect name="stage" aria-label="Application stage" defaultValue={params.stage}>
                <NativeSelectOption value="">All stages ({applications.length})</NativeSelectOption>
                {stages.map((stage) => (
                  <NativeSelectOption key={stage} value={stage}>
                    {stage} ({applications.filter((item) => item.stage === stage).length})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Button variant="outline" type="submit">
                Apply
              </Button>
            </FieldGroup>
          </form>
          {!matches.length && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BriefcaseBusiness />
                </EmptyMedia>
                <EmptyTitle>{applications.length ? "No matching applications" : "Start your job search"}</EmptyTitle>
                <EmptyDescription>
                  {applications.length ? (
                    <Link href={path}>Clear filters</Link>
                  ) : (
                    "Save a role or track an application."
                  )}
                </EmptyDescription>
              </EmptyHeader>
              <Button size="sm" variant="outline" asChild>
                <Link href="/dashboard/career?edit=new">
                  <Plus data-icon="inline-start" />
                  Add application
                </Link>
              </Button>
            </Empty>
          )}
          <div className="grid gap-4 md:auto-cols-[minmax(19rem,1fr)] md:grid-flow-col md:items-start md:overflow-x-auto md:pb-3">
            {stages.map((stage) => {
              const group = matches.filter((item) => item.stage === stage);
              if (!group.length) return null;
              return (
                <section key={stage} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-muted/60 p-3">
                  <h2 className="font-semibold">
                    {stage} ({group.length})
                  </h2>
                  <div className="flex flex-col gap-3">
                    {group.map((item) => (
                      <Card key={item.id} className="vault-lift min-w-0 wrap-anywhere">
                        <CardHeader>
                          <div className="mb-2 grid size-10 place-items-center rounded-xl bg-primary/10 font-semibold text-primary">
                            {item.company.slice(0, 2).toUpperCase()}
                          </div>
                          <CardTitle>{item.position}</CardTitle>
                          <CardDescription>{item.company}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col gap-2 text-sm">
                          {item.applied_on && <time dateTime={item.applied_on}>Applied {item.applied_on}</time>}
                          {item.contact && <p>{item.contact}</p>}
                          {item.resume && (
                            <p>
                              Resume /{" "}
                              {/^https:\/\//i.test(item.resume) ? (
                                <a className="underline" href={item.resume} target="_blank" rel="noreferrer">
                                  {item.resume}
                                </a>
                              ) : (
                                item.resume
                              )}
                            </p>
                          )}
                          {links.map(({ field, label, options, url }) => {
                            const id = item[field];
                            return (
                              id && (
                                <Link key={field} className="underline" href={url + id}>
                                  {label} / {options.get(id)}
                                </Link>
                              )
                            );
                          })}
                          {item.notes && (
                            <details>
                              <summary className="cursor-pointer">Role details and notes</summary>
                              <p className="whitespace-pre-wrap">{item.notes}</p>
                            </details>
                          )}
                        </CardContent>
                        <CardFooter>
                          <Button asChild variant="outline" size="sm">
                            <Link href={`?edit=${item.id}`}>Edit application</Link>
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
