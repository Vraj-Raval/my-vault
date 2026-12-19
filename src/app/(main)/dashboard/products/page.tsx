import type { Metadata } from "next";

import { AddProductDrawer } from "./_components/add-product-drawer";
import { products, statuses } from "./_components/data";
import { Products } from "./_components/products";

export const metadata: Metadata = {
  title: "Open Source Product Management Dashboard with shadcn/ui",
  description: "Manage an ecommerce product catalog with categories, inventory, availability, pricing, and sales.",
  alternates: { canonical: "/dashboard/products" },
};

export default function Page() {
  return (
    <div data-content-padding="false">
      <div className="flex h-[calc(100dvh-var(--dashboard-header-height))] min-h-0 min-w-0 flex-col gap-4 md:gap-6">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-4 px-4 pt-4 md:px-6 md:pt-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl leading-none font-normal tracking-tight">Products</h1>
            <p className="text-muted-foreground text-sm">
              {products.length} products &middot;{" "}
              {products.reduce((sum, item) => sum + item.stock, 0).toLocaleString("en-US")} units in stock
            </p>
          </div>
          <dl className="flex gap-4 divide-x sm:ml-auto">
            {statuses.map((status) => (
              <div key={status} className="pr-4">
                <dt className="text-xs text-muted-foreground">{status}</dt>
                <dd className="text-xl font-semibold tabular-nums">
                  {products.filter((p) => p.status === status).length}
                </dd>
              </div>
            ))}
          </dl>
          <AddProductDrawer />
        </div>
        <Products />
      </div>
    </div>
  );
}
