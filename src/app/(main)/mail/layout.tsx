import type { ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";

import { MailSidebar } from "./_components/mail-sidebar";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="relative h-dvh overflow-hidden bg-muted/40">
      <SidebarProvider className="h-full min-h-0">
        <MailSidebar />
        <div className="min-w-0 flex-1 p-0 md:p-3">{children}</div>
      </SidebarProvider>
    </div>
  );
}
