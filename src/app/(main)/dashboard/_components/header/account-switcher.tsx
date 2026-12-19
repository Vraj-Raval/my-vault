"use client";

import Link from "next/link";

import { LogOut, Settings } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/lib/utils";
import { signOut } from "@/server/auth-actions";

export function AccountSwitcher({
  email,
  displayName,
  avatarUrl,
}: {
  readonly email: string;
  readonly displayName?: string;
  readonly avatarUrl?: string;
}) {
  const avatarSrc = avatarUrl && avatarUrl.length > 0 ? avatarUrl : undefined;
  const emailPrefix = email.split("@")[0];
  const name =
    displayName && displayName.length > 0
      ? displayName
      : emailPrefix && emailPrefix.length > 0
        ? emailPrefix
        : "Account";

  async function handleSignOut() {
    try {
      const result = await signOut();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      window.location.replace("/auth/v1/login");
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${name}`}
          className="flex max-w-44 items-center gap-2 rounded-full border border-transparent py-0.5 pr-1 pl-0.5 transition-colors hover:border-border hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:pr-2.5"
        >
          <Avatar className="size-8">
            <AvatarImage src={avatarSrc} alt={name} />
            <AvatarFallback>{getInitials(name)}</AvatarFallback>
          </Avatar>
          <span className="hidden truncate font-medium text-sm sm:inline">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56 rounded-lg" side="bottom" align="end" sideOffset={4}>
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <Avatar className="size-8">
              <AvatarImage src={avatarSrc} alt={name} />
              <AvatarFallback>{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium text-sm">{name}</span>
              <span className="text-muted-foreground truncate text-xs">{email}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/dashboard/settings">
              <Settings />
              Settings
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
