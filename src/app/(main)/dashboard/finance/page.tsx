import type { Metadata } from "next";

import { readMoney } from "./_components/records";
import { TransactionsOverviewCard } from "./_components/transactions-overview-card";

export const metadata: Metadata = { title: "Money | My Vault" };

export default async function Page() {
  return <TransactionsOverviewCard entries={await readMoney()} />;
}
