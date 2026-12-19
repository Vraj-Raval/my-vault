import Link from "next/link";

import { Bike, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { currencies, money } from "../finance/_components/money";
import { saveRide } from "./_components/actions";
import { currentKm, readRide, rideKinds } from "./_components/records";

export const metadata: Metadata = { title: "My Ride | My Vault" };

const path = "/dashboard/my-ride";
type Params = { add?: string; edit?: string; filter?: string; q?: string; error?: string };
const labels = {
  Bike: "Make and model",
  Odometer: "Reading",
  Fuel: "Fuel station (optional)",
  Service: "Work performed",
  Expense: "Expense (insurance, accessories or other)",
  Document: "Document name",
  Reminder: "Reminder name",
};

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, rows] = await Promise.all([searchParams, readRide()]);
  if (!rows) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {rows === undefined
            ? "My Ride needs the Supabase bike records migration before you can add entries."
            : "Could not load bike records. Refresh to retry."}
        </AlertDescription>
      </Alert>
    );
  }
  const bike = rows.find((row) => row.kind === "Bike");
  const current = rows.find((row) => row.id === params.edit);
  const requested = rideKinds.find((value) => value === params.add && (value !== "Bike" || !bike));
  const kind = current?.kind ?? requested;
  const reading = currentKm(rows);
  const paid = kind === "Service" || kind === "Expense" || kind === "Fuel";
  const measured = kind === "Odometer" || kind === "Fuel" || kind === "Service" || kind === "Bike";
  const reminder = kind === "Service" || kind === "Reminder" || kind === "Document" || kind === "Expense";
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const history = rows.filter(
    (row) =>
      row.kind !== "Bike" &&
      (!params.filter || params.filter === row.kind) &&
      [row.title, row.garage, row.notes, row.kind, row.reference].some((value) => value.toLowerCase().includes(q)),
  );
  const upcoming = rows
    .filter((row) => !row.done && (row.due_date || row.due_km))
    .sort(
      (a, b) =>
        Number(!!b.due_km && reading >= b.due_km) - Number(!!a.due_km && reading >= a.due_km) ||
        (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") ||
        (a.due_km ?? 0) - (b.due_km ?? 0),
    );

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
          <Bike className="size-5" aria-hidden />
        </div>
        <div>
          <p className="vault-kicker">Garage</p>
          <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">My Ride</h1>
        </div>
      </div>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "input"
              ? "Check the details. Reminders need a date or a kilometre threshold."
              : "Could not save this record. Refresh to check for changes."}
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
              {paid
                ? "Costs appear in Money automatically. Enter the total paid."
                : "The highest recorded odometer reading determines the current distance."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              key={current?.id ?? kind}
              action={saveRide.bind(null, kind, current?.id ?? null, current?.updated_at ?? null)}
            >
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                {kind !== "Odometer" && (
                  <Field>
                    <FieldLabel htmlFor="title">{labels[kind]}</FieldLabel>
                    <Input
                      id="title"
                      name="title"
                      defaultValue={current?.title}
                      maxLength={180}
                      required={kind !== "Fuel"}
                    />
                  </Field>
                )}
                {kind !== "Reminder" && (
                  <Field>
                    <FieldLabel htmlFor="entry_date">{kind === "Bike" ? "Purchase date" : "Date"}</FieldLabel>
                    <Input
                      id="entry_date"
                      name="entry_date"
                      type="date"
                      required={paid || kind === "Odometer"}
                      defaultValue={current?.entry_date ?? ""}
                    />
                  </Field>
                )}
                {kind === "Bike" && (
                  <>
                    <Field>
                      <FieldLabel htmlFor="model_year">Model year</FieldLabel>
                      <Input
                        id="model_year"
                        name="model_year"
                        type="number"
                        min={1800}
                        max={2200}
                        defaultValue={current?.model_year ?? ""}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="registration">Registration</FieldLabel>
                      <Input
                        id="registration"
                        name="registration"
                        maxLength={80}
                        defaultValue={current?.registration}
                      />
                    </Field>
                  </>
                )}
                {measured && (
                  <Field>
                    <FieldLabel htmlFor="odometer">Odometer (km)</FieldLabel>
                    <Input
                      id="odometer"
                      name="odometer"
                      type="number"
                      min={0}
                      max={9999999}
                      required
                      defaultValue={current?.odometer ?? ""}
                    />
                  </Field>
                )}
                {kind === "Service" && (
                  <Field>
                    <FieldLabel htmlFor="garage">Garage</FieldLabel>
                    <Input id="garage" name="garage" defaultValue={current?.garage} maxLength={150} />
                  </Field>
                )}
                {kind === "Fuel" && (
                  <Field>
                    <FieldLabel htmlFor="litres">Fuel (litres)</FieldLabel>
                    <Input
                      id="litres"
                      name="litres"
                      type="number"
                      required
                      min="0.001"
                      max="999999.999"
                      step="0.001"
                      defaultValue={current?.litres ?? ""}
                    />
                  </Field>
                )}
                {paid && (
                  <>
                    <Field>
                      <FieldLabel htmlFor="amount">Total cost</FieldLabel>
                      <Input
                        id="amount"
                        name="amount"
                        type="number"
                        min="0.01"
                        max="9999999999.99"
                        step="0.01"
                        required={kind !== "Service"}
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
                  </>
                )}
                {reminder && (
                  <>
                    <Field>
                      <FieldLabel htmlFor="due_date">Next due date</FieldLabel>
                      <Input id="due_date" type="date" name="due_date" defaultValue={current?.due_date ?? ""} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="due_km">Due at odometer (km)</FieldLabel>
                      <Input
                        id="due_km"
                        name="due_km"
                        type="number"
                        min={1}
                        max={9999999}
                        defaultValue={current?.due_km ?? ""}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="status">Reminder status</FieldLabel>
                      <NativeSelect id="status" name="status" defaultValue={current?.done ? "done" : "active"}>
                        <NativeSelectOption value="active">Active</NativeSelectOption>
                        <NativeSelectOption value="done">Completed</NativeSelectOption>
                      </NativeSelect>
                    </Field>
                    <p className="text-muted-foreground text-sm">
                      Set a date, a kilometre threshold or both. Use your manual to choose the next reading.
                    </p>
                  </>
                )}
                {kind !== "Odometer" && (
                  <Field className="col-span-full">
                    <FieldLabel htmlFor="reference">Receipt or document reference (name or HTTPS link)</FieldLabel>
                    <Input id="reference" name="reference" maxLength={1000} defaultValue={current?.reference} />
                  </Field>
                )}
                <Field className="col-span-full">
                  <FieldLabel htmlFor="notes">Notes</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={5000} defaultValue={current?.notes} />
                </Field>
                <Field orientation="horizontal" className="col-span-full flex-wrap">
                  <Button type="submit">Save {kind.toLowerCase()}</Button>
                  <Button variant="outline" asChild>
                    <Link href={path}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete record</summary>
                      {current.amount_minor && <p>This also removes the expense from Money.</p>}
                      {kind === "Bike" && <p>Log entries and reminders will remain in this account.</p>}
                      <Button type="submit" name="remove" value="yes" formNoValidate variant="destructive">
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
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="vault-feature lg:col-span-3">
              <CardHeader>
                <Bike className="mb-4 size-9" aria-hidden />
                <CardTitle className="wrap-anywhere">{bike?.title ?? "Bike profile"}</CardTitle>
                <CardDescription>
                  {bike
                    ? [bike.model_year, bike.registration, bike.entry_date].filter(Boolean).join(" / ")
                    : "Add your bike details and starting odometer reading."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-2">
                <p className="font-semibold text-4xl tracking-tight tabular-nums md:text-5xl">
                  {reading.toLocaleString("en-IN")} km
                </p>
                <p className="text-sm">Highest recorded reading</p>
              </CardContent>
              <CardFooter className="flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={bike ? "?edit=" + bike.id : "?add=Bike"}>{bike ? "Edit bike" : "Add bike"}</Link>
                </Button>
                <Button asChild>
                  <Link href="?add=Odometer">Log reading</Link>
                </Button>
              </CardFooter>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Maintenance &amp; renewals</CardTitle>
                <CardDescription>Active reminders ({upcoming.length})</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-2 text-sm">
                {!upcoming.length && <p>No active reminders.</p>}
                {upcoming.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={"?edit=" + item.id}
                    className="flex flex-wrap justify-between gap-2 hover:underline"
                  >
                    <span className="wrap-anywhere">{item.title}</span>
                    <span>
                      {item.due_date}{" "}
                      {item.due_km && (reading >= item.due_km ? "Due now" : item.due_km - reading + " km left")}
                    </span>
                  </Link>
                ))}
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline">
                  <Link href="?add=Reminder">Add reminder</Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(["Fuel", "Service", "Expense", "Document"] as const).map((type) => {
              const records = rows.filter((row) => row.kind === type);
              return (
                <Link href={"?filter=" + type} key={type} className="vault-lift vault-frame flex flex-col gap-1">
                  <span className="text-sm text-muted-foreground">{type}</span>
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {type === "Fuel"
                      ? records
                          .reduce((sum, row) => sum + (row.litres ?? 0), 0)
                          .toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " L"
                      : records.length}
                  </span>
                  <span className="text-xs text-muted-foreground">{records[0]?.entry_date ?? "View records"}</span>
                </Link>
              );
            })}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Bike log</CardTitle>
              <CardDescription>Fuel, service and other costs appear in Money.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {(["Fuel", "Service", "Expense", "Document"] as const).map((type) => (
                  <Button key={type} asChild variant="outline" size="sm">
                    <Link href={"?add=" + type}>Add {type.toLowerCase()}</Link>
                  </Button>
                ))}
              </div>
              <form className="vault-toolbar" action={path}>
                <FieldGroup className="flex-row flex-wrap items-center gap-2">
                  <Field className="min-w-36 flex-1">
                    <Input
                      type="search"
                      name="q"
                      aria-label="Search bike log"
                      placeholder="Search log"
                      defaultValue={q}
                    />
                  </Field>
                  <NativeSelect name="filter" aria-label="Record type" defaultValue={params.filter}>
                    <NativeSelectOption value="">All records</NativeSelectOption>
                    {rideKinds.slice(1).map((type) => (
                      <NativeSelectOption key={type}>{type}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <Button type="submit" variant="outline">
                    Apply
                  </Button>
                </FieldGroup>
              </form>
              {!history.length && (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Bike />
                    </EmptyMedia>
                    <EmptyTitle>No matching records</EmptyTitle>
                    <EmptyDescription>
                      {q || params.filter ? (
                        <Link href={path}>Clear filters</Link>
                      ) : (
                        "Log a reading or your next fill-up."
                      )}
                    </EmptyDescription>
                  </EmptyHeader>
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/dashboard/my-ride?add=Fuel">
                      <Plus data-icon="inline-start" />
                      Log fuel
                    </Link>
                  </Button>
                </Empty>
              )}
              <div className="divide-y">
                {history.map((row) => (
                  <div key={row.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                    <span className="rounded-lg bg-muted px-3 py-2 text-xs font-medium">{row.kind}</span>
                    <div className="min-w-36 flex-1 wrap-anywhere">
                      <p className="font-medium">{row.title}</p>
                      <p className="text-muted-foreground">
                        {[
                          row.entry_date,
                          row.odometer !== null ? row.odometer + " km" : null,
                          row.garage,
                          row.litres && row.litres + " L",
                        ]
                          .filter(Boolean)
                          .join(" / ")}
                      </p>
                      {(row.due_date || row.due_km) && (
                        <p>
                          {row.done ? "Completed" : "Due"} {row.due_date} {row.due_km && row.due_km + " km"}
                        </p>
                      )}
                      {row.reference &&
                        (/^https:\/\//i.test(row.reference) ? (
                          <a href={row.reference} className="underline" target="_blank" rel="noreferrer">
                            Open document
                          </a>
                        ) : (
                          <p>{row.reference}</p>
                        ))}
                      {row.notes && <p className="whitespace-pre-wrap">{row.notes}</p>}
                    </div>
                    {row.amount_minor && (
                      <div className="tabular-nums">
                        <p>{money(row.amount_minor, row.currency)}</p>
                        {row.litres && <p>{money(row.amount_minor / row.litres, row.currency)} / L</p>}
                      </div>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={"?edit=" + row.id} aria-label={"Edit " + row.title}>
                        Edit
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </section>
  );
}
