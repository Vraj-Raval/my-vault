import Link from "next/link";

import { CalendarClock, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { dateKey, shift } from "../_components/personal-records";
import { currencies, money } from "../finance/_components/money";
import { saveRenewal } from "./_components/actions";
import { frequencies, type Renewal, readRenewals } from "./_components/records";

export const metadata: Metadata = { title: "Life Admin | My Vault" };
const path = "/dashboard/life-admin";
type Params = { q?: string; filter?: string; add?: string; edit?: string; error?: string };

function version({ id, updated_at, due_date, anchor_day }: Renewal) {
  return { id, updated_at, due_date, anchor_day };
}

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, rows] = await Promise.all([searchParams, readRenewals()]);
  if (!rows) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {rows === undefined
            ? "Subscriptions and document renewals need the Supabase renewals migration."
            : "Could not load renewals. Refresh to retry."}
        </AlertDescription>
      </Alert>
    );
  }

  const today = dateKey();
  const coming = rows.filter((row) => row.active && row.due_date <= shift(today, 30));
  const current = rows.find((item) => item.id === params.edit);
  const kind = current?.kind ?? (params.add === "Document" || params.add === "Subscription" ? params.add : null);
  const subscription = kind === "Subscription";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const matches = rows
    .filter((row) => {
      if (params.filter && row.kind !== params.filter) return false;
      return [row.title, row.notes, row.reference].some((text) => text.toLowerCase().includes(q.toLowerCase()));
    })
    .sort((a, b) => Number(b.active) - Number(a.active));

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <CalendarClock className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Payments and renewals</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Life Admin</h1>
          </div>
        </div>
        {!kind && (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="?add=Document">Add document</Link>
            </Button>
            <Button asChild>
              <Link href="?add=Subscription">Add subscription</Link>
            </Button>
          </div>
        )}
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "save"
              ? "Could not confirm this change. Check the latest schedule and Money before retrying."
              : "Check the name, date and amount. Use up to two decimal places."}
          </AlertDescription>
        </Alert>
      )}
      {kind ? (
        <Card className="vault-editor">
          <CardHeader>
            <CardTitle>
              {current ? "Edit" : "Add"} {kind.toLowerCase()}
            </CardTitle>
            <CardDescription>
              Active dates appear in Calendar and on Today as they approach. Confirm paid amounts to record expenses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={saveRenewal.bind(null, kind, current ? version(current) : null)}>
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="title">{kind} name</FieldLabel>
                  <Input name="title" id="title" required maxLength={180} defaultValue={current?.title} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="due_date">{subscription ? "Next payment" : "Renewal date"}</FieldLabel>
                  <Input name="due_date" id="due_date" type="date" required defaultValue={current?.due_date} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="frequency">Repeat</FieldLabel>
                  <NativeSelect
                    id="frequency"
                    name="frequency"
                    className="w-full"
                    defaultValue={current?.frequency ?? (subscription ? "Monthly" : "Once")}
                  >
                    {frequencies.map((value) => (
                      <NativeSelectOption key={value}>{value}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="status">Schedule</FieldLabel>
                  <NativeSelect
                    id="status"
                    name="status"
                    className="w-full"
                    defaultValue={current?.active === false ? "inactive" : "active"}
                  >
                    <NativeSelectOption value="active">Active</NativeSelectOption>
                    <NativeSelectOption value="inactive">Inactive</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="amount">
                    {subscription ? "Price per payment" : "Renewal fee (optional)"}
                  </FieldLabel>
                  <Input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required={subscription}
                    defaultValue={current?.amount_minor ? current.amount_minor / 100 : ""}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="currency">Currency</FieldLabel>
                  <NativeSelect id="currency" name="currency" defaultValue={current?.currency} className="w-full">
                    {currencies.map((code) => (
                      <NativeSelectOption key={code}>{code}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field className="col-span-full">
                  <FieldLabel htmlFor="reference">Reference or HTTPS link</FieldLabel>
                  <Input id="reference" name="reference" maxLength={1000} defaultValue={current?.reference} />
                </Field>
                <Field className="col-span-full">
                  <FieldLabel htmlFor="notes">Notes</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={5000} defaultValue={current?.notes} />
                </Field>
                <Field orientation="horizontal" className="col-span-full flex-wrap">
                  <Button type="submit">Save {kind.toLowerCase()}</Button>
                  <Button asChild variant="outline">
                    <Link href={path}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete schedule</summary>
                      <p>Previous payments stay in Money.</p>
                      <Button type="submit" name="action" value="delete" formNoValidate variant="destructive">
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
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="vault-feature">
              <CardHeader>
                <CardDescription>Due within 30 days, including overdue</CardDescription>
                <CardTitle>
                  <span className="text-4xl font-semibold">{coming.length}</span> renewals
                </CardTitle>
              </CardHeader>
              <CardContent className="mt-auto flex flex-wrap gap-2">
                {currencies.map((unit) => {
                  const cost = coming.reduce(
                    (sum, row) => sum + (row.currency === unit ? (row.amount_minor ?? 0) : 0),
                    0,
                  );
                  return cost ? (
                    <span key={unit} className="text-lg font-medium tabular-nums">
                      {money(cost, unit)}
                    </span>
                  ) : null;
                })}
                {!coming.some((row) => row.amount_minor) && <span>No fees scheduled</span>}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Up next</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col divide-y">
                {rows
                  .filter((row) => row.active)
                  .slice(0, 3)
                  .map((row) => (
                    <Link
                      className="grid grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm hover:text-primary"
                      key={row.id}
                      href={"?edit=" + row.id}
                    >
                      <time className={row.due_date < today ? "text-destructive" : "text-muted-foreground"}>
                        {row.due_date}
                      </time>
                      <span className="truncate font-medium">{row.title}</span>
                      <span className="text-xs">{row.frequency}</span>
                    </Link>
                  ))}
                {!rows.some((row) => row.active) && (
                  <span className="text-sm text-muted-foreground">
                    Active subscriptions and expiry dates appear here.
                  </span>
                )}
              </CardContent>
            </Card>
          </div>
          <form className="vault-toolbar" action={path}>
            <FieldGroup className="flex-row flex-wrap items-center gap-2">
              <Field className="min-w-40 flex-1">
                <Input
                  type="search"
                  name="q"
                  aria-label="Search renewals"
                  placeholder="Search renewals"
                  defaultValue={q}
                />
              </Field>
              <NativeSelect name="filter" aria-label="Renewal type" defaultValue={params.filter}>
                <NativeSelectOption value="">All renewals</NativeSelectOption>
                <NativeSelectOption value="Subscription">Subscriptions</NativeSelectOption>
                <NativeSelectOption value="Document">Documents</NativeSelectOption>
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
                  <CalendarClock />
                </EmptyMedia>
                <EmptyTitle>{rows.length ? "No matching renewals" : "No renewals yet"}</EmptyTitle>
                <EmptyDescription>
                  {rows.length ? (
                    <Link href={path}>Clear filters</Link>
                  ) : (
                    "Add a subscription or a document expiry date."
                  )}
                </EmptyDescription>
              </EmptyHeader>
              <Button size="sm" variant="outline" asChild>
                <Link href="/dashboard/life-admin?add=Document">
                  <Plus data-icon="inline-start" />
                  Add document
                </Link>
              </Button>
            </Empty>
          )}
          <div className="flex flex-col gap-3">
            {matches.map((row) => (
              <Card
                key={row.id}
                id={"renewal-" + row.id}
                className="grid min-w-0 scroll-mt-20 wrap-anywhere lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] lg:items-center lg:py-4"
              >
                <CardHeader>
                  <CardDescription>
                    {row.kind} / {row.active ? row.frequency : "Inactive"}
                  </CardDescription>
                  <CardTitle>{row.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 text-sm">
                  <time dateTime={row.due_date}>
                    {row.active ? "Due" : "Scheduled date"} {row.due_date}
                  </time>
                  {row.amount_minor && <p className="font-semibold">{money(row.amount_minor, row.currency)}</p>}
                  {row.reference &&
                    (/^https:\/\//i.test(row.reference) ? (
                      <a className="underline" href={row.reference} target="_blank" rel="noreferrer">
                        Open reference
                      </a>
                    ) : (
                      <p>{row.reference}</p>
                    ))}
                  {row.notes && <p className="whitespace-pre-wrap">{row.notes}</p>}
                  {row.active && (
                    <details key={row.updated_at}>
                      <summary className="cursor-pointer font-medium text-primary">
                        {row.amount_minor ? "Record payment" : "Mark renewed"}
                      </summary>
                      <form className="mt-3" action={saveRenewal.bind(null, row.kind, version(row))}>
                        <FieldGroup className="gap-3">
                          {row.amount_minor ? (
                            <Field>
                              <FieldLabel htmlFor={row.id}>Date paid</FieldLabel>
                              <Input id={row.id} type="date" name="paid_on" required defaultValue={row.due_date} />
                              <p>This adds one expense to Money.</p>
                            </Field>
                          ) : (
                            <input type="hidden" name="paid_on" value={row.due_date} />
                          )}
                          <p>
                            {row.frequency === "Once"
                              ? "This ends the schedule."
                              : "Advances the schedule by one period."}
                          </p>
                          <Button type="submit" name="action" value="complete">
                            Confirm
                          </Button>
                        </FieldGroup>
                      </form>
                    </details>
                  )}
                </CardContent>
                <CardFooter className="lg:border-none lg:bg-transparent lg:py-0">
                  <Button asChild size="sm" variant="outline">
                    <Link href={"?edit=" + row.id} aria-label={"Edit " + row.title}>
                      Edit
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
