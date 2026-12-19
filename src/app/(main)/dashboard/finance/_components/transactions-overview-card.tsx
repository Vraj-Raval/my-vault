"use client";

import { useEffect, useState, useTransition } from "react";

import Link from "next/link";

import { format } from "date-fns";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";

import { changeMoney } from "./actions";
import { type Currency, currencies, type Entry, type Kind, kinds, money, summarize } from "./money";
import { OverviewKpis } from "./overview-kpis";

const labels = { expense: "Expense", income: "Income", budget: "Budget" };

export function TransactionsOverviewCard({ entries }: { entries: Entry[] | null }) {
  const [month, setMonth] = useState("");
  const [currency, setCurrency] = useState<Currency>("INR");
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ kind: Kind; entry?: Entry } | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMonth(format(new Date(), "yyyy-MM"));
  }, []);

  if (!entries) {
    return (
      <Card>
        <CardContent role="alert">
          Could not load Money. <Button onClick={() => location.reload()}>Try again</Button>
        </CardContent>
      </Card>
    );
  }
  if (!month) return <p role="status">Loading Money…</p>;

  const rows = entries.filter((entry) => entry.currency === currency && entry.entry_date.startsWith(month));
  const totals = summarize(rows);
  const query = search.trim().toLowerCase();
  const matches = rows.filter(
    (row) =>
      (!filter || row.kind === filter) &&
      [row.category, row.description, row.entry_date].some((text) => text.toLowerCase().includes(query)),
  );
  const spent = new Map<string, number>();
  for (const row of rows) {
    const key = row.category.toLowerCase();
    if (row.kind === "expense") spent.set(key, (spent.get(key) ?? 0) + row.amount_minor);
  }
  const categories = [...new Set(entries.map((row) => row.category))].sort();
  const editing = editor?.entry;
  const today = format(new Date(), "yyyy-MM-dd");
  const defaultDate = editing?.entry_date ?? (today.startsWith(month) ? today : month + "-01");

  function open(kind: Kind, entry?: Entry) {
    setError("");
    setMessage("");
    setEditor({ kind, entry });
  }

  function save(command: unknown, date?: string, unit?: Currency) {
    setError("");
    setMessage("");
    startTransition(async () => {
      try {
        const failure = await changeMoney(command);
        if (failure) return setError(failure);
        if (date && unit) {
          setCurrency(unit);
          setMonth(date.slice(0, 7));
          setFilter("");
          setSearch("");
          setEditor(null);
        }
        setMessage(date ? "Entry saved." : "Entry deleted.");
      } catch {
        setError("Could not confirm the change. Refresh to check your entries.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="vault-kicker">Cash flow and budgets</p>
          <h1 className="font-semibold text-3xl tracking-tight">Money</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="month"
            aria-label="Month"
            className="w-auto max-w-full"
            value={month}
            onChange={(event) => {
              if (event.target.value) setMonth(event.target.value);
            }}
          />
          <NativeSelect
            aria-label="Display currency"
            value={currency}
            onChange={(event) => setCurrency(event.target.value as Currency)}
          >
            {currencies.map((unit) => (
              <NativeSelectOption key={unit} value={unit}>
                {unit}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button asChild variant="outline">
            <Link href="/dashboard/life-admin?filter=Subscription">Subscriptions</Link>
          </Button>
          <Button asChild variant="outline">
            <a href="/dashboard/export" download>
              Export data
            </a>
          </Button>
        </div>
      </div>
      <OverviewKpis totals={totals.length ? totals : [{ month, currency, income: 0, expense: 0 }]} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => open("expense")}>
          Add expense
        </Button>
        <Button disabled={pending} variant="outline" onClick={() => open("income")}>
          Add income
        </Button>
        <Button disabled={pending} variant="outline" onClick={() => open("budget")}>
          Set budget
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm empty:hidden">
        {pending ? "Saving…" : message}
      </p>
      {!editor && error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="vault-panel">
        <Card>
          <CardHeader>
            <CardTitle>Monthly entries · {matches.length}</CardTitle>
            <CardDescription>Budget limits track expenses with the same category and currency.</CardDescription>
            <div className="flex flex-wrap gap-2 pt-2">
              <Input
                type="search"
                aria-label="Search entries"
                className="min-w-40 flex-1"
                placeholder="Search category, description or date"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <NativeSelect aria-label="Entry type" value={filter} onChange={(event) => setFilter(event.target.value)}>
                <NativeSelectOption value="">All entries</NativeSelectOption>
                {kinds.map((kind) => (
                  <NativeSelectOption key={kind} value={kind}>
                    {labels[kind]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </CardHeader>
          <CardContent className="divide-y">
            {!matches.length && (
              <p className="text-muted-foreground">
                {rows.length ? "No matching entries." : `No ${currency} entries for this month.`}
              </p>
            )}
            {matches.map((row) => {
              const used = spent.get(row.category.toLowerCase()) ?? 0;
              const left = row.amount_minor - used;
              return (
                <div key={row.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-32 flex-1 wrap-anywhere">
                      <p className="font-medium">{row.category}</p>
                      <p className="text-muted-foreground text-xs">
                        {labels[row.kind]} · {row.kind === "budget" ? month : row.entry_date}
                      </p>
                      {row.description && <p className="mt-1 text-muted-foreground">{row.description}</p>}
                    </div>
                    <span className="font-medium tabular-nums">{money(row.amount_minor, currency)}</span>
                    {row.rideId ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/my-ride?edit=${row.rideId}`}>Edit in My Ride</Link>
                      </Button>
                    ) : (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" disabled={pending} onClick={() => open(row.kind, row)}>
                          Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost" disabled={pending}>
                              Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete {row.kind}?</AlertDialogTitle>
                              <AlertDialogDescription className="wrap-anywhere">
                                This permanently removes {row.category} · {money(row.amount_minor, currency)}.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                onClick={() => save({ action: "delete", id: row.id, updated_at: row.updated_at })}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>
                  {row.kind === "budget" && (
                    <>
                      <Progress aria-label={row.category} value={Math.min(100, (used / row.amount_minor) * 100)} />
                      <p className={left < 0 ? "text-destructive" : "text-muted-foreground"}>
                        {money(used, currency)} spent · {money(Math.abs(left), currency)} {left < 0 ? "over" : "left"}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Spending by category</CardTitle>
              <CardDescription>Share of monthly expenses</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {!spent.size && (
                <p className="text-sm text-muted-foreground">Log an expense to see where your money goes.</p>
              )}
              {Array.from(spent)
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => {
                  const share = (100 * amount) / (totals[0]?.expense || 1);
                  return (
                    <Button
                      variant="ghost"
                      key={category}
                      type="button"
                      className="h-auto w-full items-stretch whitespace-normal flex flex-col gap-2 text-left text-sm hover:text-primary"
                      onClick={() => {
                        setFilter("expense");
                        setSearch(category);
                      }}
                    >
                      <span className="flex w-full justify-between gap-2">
                        <span className="min-w-0 truncate capitalize">{category}</span>
                        <span className="tabular-nums">{money(amount, currency)}</span>
                      </span>
                      <Progress aria-label={category} value={share} />
                    </Button>
                  );
                })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Budget watch</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {!rows.some((row) => row.kind === "budget") && (
                <Button variant="outline" disabled={pending} onClick={() => open("budget")}>
                  Create a budget
                </Button>
              )}
              {rows
                .filter((row) => row.kind === "budget")
                .map((row) => {
                  const left = row.amount_minor - (spent.get(row.category.toLowerCase()) ?? 0);
                  return (
                    <div key={row.id} className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="wrap-anywhere">{row.category}</span>
                      <span className={left < 0 ? "text-destructive" : "text-primary"}>
                        {money(Math.abs(left), currency)} {left < 0 ? "over" : "left"}
                      </span>
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        </aside>
      </div>
      <Dialog
        open={!!editor}
        onOpenChange={(open) => {
          if (!open && !pending) {
            setEditor(null);
            setError("");
          }
        }}
      >
        {editor && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit" : "New"} {editor.kind}
              </DialogTitle>
              <DialogDescription>Amounts are recorded in the selected currency without conversion.</DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const unit = form.get("currency") as Currency;
                const date = String(form.get("date")) + (editor.kind === "budget" ? "-01" : "");
                const values = { ...Object.fromEntries(form), kind: editor.kind, entry_date: date };
                save(
                  editing
                    ? { action: "edit", id: editing.id, updated_at: editing.updated_at, values }
                    : { action: "create", values },
                  date,
                  unit,
                );
              }}
            >
              <FieldGroup className="gap-4" inert={pending}>
                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel htmlFor="amount">Amount</FieldLabel>
                    <Input
                      id="amount"
                      name="amount"
                      inputMode="decimal"
                      placeholder="0.00"
                      pattern="[0-9]{1,10}([.][0-9]{1,2})?"
                      defaultValue={editing ? (editing.amount_minor / 100).toFixed(2) : ""}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="currency">Currency</FieldLabel>
                    <NativeSelect id="currency" name="currency" defaultValue={currency}>
                      {currencies.map((unit) => (
                        <NativeSelectOption key={unit} value={unit}>
                          {unit}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="category">Category</FieldLabel>
                  <Input
                    id="category"
                    name="category"
                    list="categories"
                    maxLength={80}
                    required
                    defaultValue={editing?.category}
                    placeholder={editor.kind === "income" ? "Salary" : "Groceries"}
                  />
                  <datalist id="categories">
                    {categories.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </Field>
                <Field>
                  <FieldLabel htmlFor="date">{editor.kind === "budget" ? "Budget month" : "Date"}</FieldLabel>
                  <Input
                    id="date"
                    name="date"
                    type={editor.kind === "budget" ? "month" : "date"}
                    defaultValue={editor.kind === "budget" ? month : defaultDate}
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
                  <Input id="description" name="description" maxLength={500} defaultValue={editing?.description} />
                </Field>
                {error && (
                  <p role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
                <DialogFooter>
                  <Button type="submit" disabled={pending}>
                    {pending ? "Saving…" : "Save " + editor.kind}
                  </Button>
                </DialogFooter>
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
