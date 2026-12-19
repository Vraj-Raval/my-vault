export const currencies = ["INR", "USD", "EUR", "GBP"] as const;
export const kinds = ["income", "expense", "budget"] as const;
export type Currency = (typeof currencies)[number];
export type Kind = (typeof kinds)[number];

export type Entry = {
  rideId?: string;
  id: string;
  updated_at: string;
  entry_date: string;
  category: string;
  description: string;
  currency: Currency;
  amount_minor: number;
  kind: Kind;
};

export function money(amount: number, currency: Currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

export type Total = { month: string; currency: Currency; income: number; expense: number };

export function summarize(entries: Entry[]) {
  const totals = new Map<string, Total>();
  for (const entry of entries) {
    const month = entry.entry_date.slice(0, 7);
    const currency = entry.currency;
    const key = month + currency;
    const total = totals.get(key) ?? { month, currency, income: 0, expense: 0 };
    if (entry.kind !== "budget") total[entry.kind] += entry.amount_minor;
    totals.set(key, total);
  }
  return Array.from(totals.values());
}
