import type { ReactNode } from "react";

import { Command } from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app-config";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="vault-auth">
      <div className="grid min-h-dvh grid-cols-1 p-3 lg:grid-cols-2">
        <div className="vault-auth-panel relative order-2 hidden h-full rounded-3xl lg:flex">
          <div className="text-primary-foreground absolute top-10 space-y-1 px-10">
            <Command className="size-10" />
            <h1 className="text-2xl font-medium">{APP_CONFIG.name}</h1>
            <p className="text-sm">Your personal workspace.</p>
          </div>

          <div className="absolute bottom-10 flex w-full justify-between px-10">
            <div className="text-primary-foreground flex-1 space-y-1">
              <h2 className="font-medium">Plan today</h2>
              <p className="text-sm">Keep tasks, bills and calendar reminders in view.</p>
            </div>
            <Separator orientation="vertical" className="mx-3 h-auto!" />
            <div className="text-primary-foreground flex-1 space-y-1">
              <h2 className="font-medium">Look ahead</h2>
              <p className="text-sm">Review the week and choose your next priorities.</p>
            </div>
          </div>
        </div>
        <div className="relative order-1 flex min-w-0 px-2 py-24">{children}</div>
      </div>
    </main>
  );
}
