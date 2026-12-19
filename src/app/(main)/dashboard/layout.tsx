import type { ReactNode } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { cn } from "cn";

import { AppSidebar } from "@/app/(main)/dashboard/_components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { createClient } from "@/lib/supabase/server";
import { getPreference } from "@/server/server-actions";

import { AccountSwitcher } from "./_components/header/account-switcher";
import { SearchDialog } from "./_components/header/search-dialog";
import { ThemeSwitcher } from "./_components/header/theme-switcher";
import { AVATAR_FOLDER, STORAGE_BUCKET } from "./files/_components/storage";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    redirect("/auth/v1/login");
  }
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  const email = user?.email ?? (typeof claimsData.claims.email === "string" ? claimsData.claims.email : "Account");
  const metadata = user?.user_metadata ?? claimsData.claims.user_metadata;
  const displayName =
    typeof metadata === "object" &&
    metadata !== null &&
    "full_name" in metadata &&
    typeof metadata.full_name === "string"
      ? metadata.full_name.trim()
      : "";
  const userId = user?.id ?? (typeof claimsData.claims.sub === "string" ? claimsData.claims.sub : "");
  const rawAvatarPath =
    typeof metadata === "object" &&
    metadata !== null &&
    "avatar_path" in metadata &&
    typeof metadata.avatar_path === "string"
      ? metadata.avatar_path
      : "";
  const isValidAvatar =
    Boolean(userId) &&
    rawAvatarPath.startsWith(`${userId}/${AVATAR_FOLDER}/`) &&
    !rawAvatarPath.includes("..") &&
    !rawAvatarPath.includes("\\");
  const avatarUrl = isValidAvatar
    ? ((await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(rawAvatarPath, 3600)).data?.signedUrl ?? "")
    : "";

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const [variant, collapsible] = await Promise.all([
    getPreference("sidebar_variant"),
    getPreference("sidebar_collapsible"),
  ]);

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 68)",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        email={email}
        displayName={displayName}
        avatarUrl={avatarUrl}
        variant={variant}
        collapsible={collapsible}
      />
      <SidebarInset
        className={cn(
          "[html[data-content-layout=centered]_&>*]:mx-auto",
          "[html[data-content-layout=centered]_&>*]:w-full",
          "[html[data-content-layout=centered]_&>*]:max-w-screen-2xl",
          "peer-data-[variant=inset]:border",
          "[--dashboard-header-height:--spacing(14)]",
          "vault-workspace min-w-0 overflow-x-clip",
        )}
      >
        <header
          className={cn(
            "flex h-14 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-14",
            // Handle sticky navbar style with conditional classes so blur, background, z-index, and rounded corners remain consistent across all SidebarVariant layouts.
            "[html[data-navbar-style=sticky]_&]:bg-background/50 [html[data-navbar-style=sticky]_&]:sticky [html[data-navbar-style=sticky]_&]:top-0 [html[data-navbar-style=sticky]_&]:z-50 [html[data-navbar-style=sticky]_&]:overflow-hidden [html[data-navbar-style=sticky]_&]:rounded-t-[inherit] [html[data-navbar-style=sticky]_&]:backdrop-blur-md",
          )}
        >
          <div className="flex w-full items-center justify-between px-4 lg:px-6">
            <div className="flex items-center gap-1 lg:gap-2">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
              />
              <SearchDialog />
            </div>
            <div className="flex items-center gap-2">
              <ThemeSwitcher />
              <AccountSwitcher email={email} displayName={displayName} avatarUrl={avatarUrl} />
            </div>
          </div>
        </header>
        {/* Pages can set data-content-padding="false" to render full-bleed app layouts. */}
        <div className="vault-canvas min-h-0 min-w-0 flex-1 overflow-x-hidden p-4 has-data-[content-padding=false]:p-0 md:p-6 md:has-data-[content-padding=false]:p-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
