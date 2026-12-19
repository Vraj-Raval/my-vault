"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Archive,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Keyboard,
  LogOut,
  Palette,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { APP_CONFIG } from "@/config/app-config";
import { fontOptions } from "@/lib/fonts/registry";
import { PREFERENCE_REGISTRY } from "@/lib/preferences/preferences-config";
import { THEME_PRESET_OPTIONS } from "@/lib/preferences/theme";
import { createClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utils";
import { signOut } from "@/server/auth-actions";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { getStorageUsage } from "../files/_components/actions";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  formatBytes,
  MAX_AVATAR_SIZE_BYTES,
  STORAGE_BUCKET,
  type StorageUsage,
} from "../files/_components/storage";
import {
  type AccountDetails,
  changePassword,
  getAccountDetails,
  prepareAvatarUpload,
  removeAvatar,
  saveAvatarPath,
  signOutAllSessions,
  updateProfile,
} from "./_components/actions";

function formatTimestamp(value: string | null) {
  if (!value) return "Not available";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not available";
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function Page() {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const { values, resolvedThemeMode, setPreference, resetPreferences } = usePreferencesStore(
    useShallow((state) => ({
      values: state.values,
      resolvedThemeMode: state.resolvedThemeMode,
      setPreference: state.setPreference,
      resetPreferences: state.resetPreferences,
    })),
  );

  const [account, setAccount] = useState<AccountDetails | null>(null);
  const [accountError, setAccountError] = useState("");
  const [accountLoading, setAccountLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [signingOut, setSigningOut] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const [storage, setStorage] = useState<StorageUsage | null>(null);
  const [storageError, setStorageError] = useState("");
  const [storageLoading, setStorageLoading] = useState(true);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getStorageUsage()
      .then((result) => {
        if (!active) return;
        if (result.ok) setStorage(result.data);
        else setStorageError(result.error);
      })
      .catch(() => {
        if (active) setStorageError("Could not load storage usage.");
      })
      .finally(() => {
        if (active) setStorageLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getAccountDetails()
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setAccount(result.data);
          setFullName(result.data.fullName || result.data.email.split("@")[0] || "");
        } else {
          setAccountError(result.error);
        }
      })
      .catch(() => {
        if (active) setAccountError("Could not load your account details. Please refresh the page.");
      })
      .finally(() => {
        if (active) setAccountLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const emailPrefix = account?.email.split("@")[0];
  const displayName =
    account?.fullName && account.fullName.length > 0
      ? account.fullName
      : emailPrefix && emailPrefix.length > 0
        ? emailPrefix
        : "Account";
  const avatarSrc = account?.avatarUrl && account.avatarUrl.length > 0 ? account.avatarUrl : undefined;

  const onThemePresetChange = (value: string) => {
    const preset = PREFERENCE_REGISTRY.theme_preset.values.find((item) => item === value);
    if (!preset) return;
    setPreference("theme_preset", preset);
  };

  const onThemeModeChange = (value: string) => {
    const mode = PREFERENCE_REGISTRY.theme_mode.values.find((item) => item === value);
    if (!mode) return;
    setPreference("theme_mode", mode);
  };

  const onFontChange = (value: string) => {
    const font = PREFERENCE_REGISTRY.font.values.find((item) => item === value);
    if (!font) return;
    setPreference("font", font);
  };

  const onContentLayoutChange = (value: string) => {
    const layout = PREFERENCE_REGISTRY.content_layout.values.find((item) => item === value);
    if (!layout) return;
    setPreference("content_layout", layout);
  };

  const onNavbarStyleChange = (value: string) => {
    const style = PREFERENCE_REGISTRY.navbar_style.values.find((item) => item === value);
    if (!style) return;
    setPreference("navbar_style", style);
  };

  const onSidebarStyleChange = (value: string) => {
    const variant = PREFERENCE_REGISTRY.sidebar_variant.values.find((item) => item === value);
    if (!variant) return;
    setPreference("sidebar_variant", variant);
  };

  const onSidebarCollapseChange = (value: string) => {
    const collapsible = PREFERENCE_REGISTRY.sidebar_collapsible.values.find((item) => item === value);
    if (!collapsible) return;
    setPreference("sidebar_collapsible", collapsible);
  };

  const handleResetAppearance = () => {
    resetPreferences();
    toast.success("Appearance preferences reset to defaults.");
  };

  const refreshStorageUsage = async () => {
    try {
      const result = await getStorageUsage();
      if (result.ok) {
        setStorage(result.data);
        setStorageError("");
      }
    } catch {
      // Ignore silent refresh failure.
    }
  };

  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setAvatarError("");
    if (!ALLOWED_AVATAR_MIME_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
      setAvatarError("Choose a PNG, JPG, WebP, or GIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setAvatarError(`Profile photo must be ${formatBytes(MAX_AVATAR_SIZE_BYTES)} or smaller.`);
      return;
    }

    setAvatarBusy(true);
    try {
      const prepared = await prepareAvatarUpload({ fileSize: file.size, mimeType: file.type });
      if (!prepared.ok) {
        setAvatarError(prepared.error);
        return;
      }

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from(STORAGE_BUCKET).upload(prepared.data.path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });

      if (uploadError) {
        setAvatarError(uploadError.message);
        return;
      }

      const saved = await saveAvatarPath(prepared.data.path);
      if (!saved.ok) {
        await supabase.storage.from(STORAGE_BUCKET).remove([prepared.data.path]);
        setAvatarError(saved.error);
        return;
      }

      setAccount((prev) =>
        prev ? { ...prev, avatarPath: saved.data.avatarPath, avatarUrl: saved.data.avatarUrl } : prev,
      );
      await refreshStorageUsage();
      router.refresh();
      toast.success("Profile photo updated.");
    } catch {
      setAvatarError("Could not upload your profile photo. Please try again.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError("");
    setAvatarBusy(true);
    try {
      const result = await removeAvatar();
      if (!result.ok) {
        setAvatarError(result.error);
        return;
      }
      setAccount((prev) => (prev ? { ...prev, avatarPath: null, avatarUrl: null } : prev));
      await refreshStorageUsage();
      router.refresh();
      toast.success("Profile photo removed.");
    } catch {
      setAvatarError("Could not remove your profile photo. Please try again.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      setProfileError("Enter a display name.");
      return;
    }
    setProfileError("");
    setProfileSaving(true);
    try {
      const result = await updateProfile({ fullName: trimmed });
      if (!result.ok) {
        setProfileError(result.error);
        return;
      }
      setAccount((prev) => (prev ? { ...prev, fullName: trimmed } : prev));
      router.refresh();
      toast.success("Profile updated.");
    } catch {
      setProfileError("Could not update your profile. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setConfirmError("");

    let invalid = false;
    if (newPassword.length < 8) {
      setPasswordError("Use at least 8 characters.");
      invalid = true;
    }
    if (confirmPassword !== newPassword) {
      setConfirmError("Passwords do not match.");
      invalid = true;
    }
    if (invalid) return;

    setPasswordSaving(true);
    try {
      const result = await changePassword({ password: newPassword, confirmPassword });
      if (!result.ok) {
        setPasswordError(result.error);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } catch {
      setPasswordError("Could not update your password. Please try again.");
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const result = await signOut();
      if (!result.ok) {
        toast.error(result.error);
        setSigningOut(false);
        return;
      }
      window.location.replace("/auth/v1/login");
    } catch {
      toast.error("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  async function handleSignOutAll() {
    setSigningOutAll(true);
    try {
      const result = await signOutAllSessions();
      if (!result.ok) {
        toast.error(result.error);
        setSigningOutAll(false);
        return;
      }
      window.location.replace("/auth/v1/login");
    } catch {
      toast.error("Could not sign out of all devices. Please try again.");
      setSigningOutAll(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Settings className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Preferences</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Settings</h1>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/backup">
            <Archive data-icon="inline-start" />
            Backup and restore
          </Link>
        </Button>
      </header>

      <Tabs defaultValue="appearance" className="gap-5">
        <div className="touch-pan-x scrollbar-none overflow-x-auto overscroll-x-contain">
          <TabsList>
            <TabsTrigger value="appearance">
              <Palette />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="account">
              <UserRound />
              Account
            </TabsTrigger>
            <TabsTrigger value="security">
              <ShieldCheck />
              Security
            </TabsTrigger>
            <TabsTrigger value="workspace">
              <Database />
              Data &amp; workspace
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="appearance" className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Theme &amp; typography</CardTitle>
              <CardDescription>Changes apply immediately and are saved in this browser using cookies.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="settings-theme-preset">Theme preset</FieldLabel>
                  <Select value={values.theme_preset} onValueChange={onThemePresetChange}>
                    <SelectTrigger id="settings-theme-preset" className="w-full">
                      <SelectValue placeholder="Choose preset" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {THEME_PRESET_OPTIONS.map((preset) => (
                          <SelectItem key={preset.value} value={preset.value}>
                            <span
                              className="size-2.5 rounded-full"
                              style={{
                                backgroundColor:
                                  resolvedThemeMode === "dark" ? preset.primary.dark : preset.primary.light,
                              }}
                            />
                            {preset.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription>Switch between the indigo default and preset palettes.</FieldDescription>
                </Field>

                <Field>
                  <FieldLabel htmlFor="settings-font">Font family</FieldLabel>
                  <Select value={values.font} onValueChange={onFontChange}>
                    <SelectTrigger id="settings-font" className="w-full">
                      <SelectValue placeholder="Choose font" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {fontOptions.map((font) => (
                          <SelectItem key={font.key} value={font.key}>
                            {font.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription>Applied across headings, body text, and tables.</FieldDescription>
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel>Color mode</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    value={values.theme_mode}
                    onValueChange={onThemeModeChange}
                    className="w-full sm:w-fit"
                  >
                    <ToggleGroupItem value="light" aria-label="Light mode" className="flex-1 sm:flex-none sm:px-5">
                      Light
                    </ToggleGroupItem>
                    <ToggleGroupItem value="dark" aria-label="Dark mode" className="flex-1 sm:flex-none sm:px-5">
                      Dark
                    </ToggleGroupItem>
                    <ToggleGroupItem value="system" aria-label="System mode" className="flex-1 sm:flex-none sm:px-5">
                      System
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <FieldDescription>Follows your device theme when set to System.</FieldDescription>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Layout &amp; navigation</CardTitle>
              <CardDescription>Adjust page width, sticky header behavior, and sidebar style.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 md:grid-cols-2">
                <Field>
                  <FieldLabel>Page layout</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    value={values.content_layout}
                    onValueChange={onContentLayoutChange}
                    className="w-full"
                  >
                    <ToggleGroupItem value="centered" aria-label="Centered layout" className="flex-1">
                      Centered
                    </ToggleGroupItem>
                    <ToggleGroupItem value="full-width" aria-label="Full width layout" className="flex-1">
                      Full width
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>

                <Field>
                  <FieldLabel>Navbar behavior</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    value={values.navbar_style}
                    onValueChange={onNavbarStyleChange}
                    className="w-full"
                  >
                    <ToggleGroupItem value="sticky" aria-label="Sticky navbar" className="flex-1">
                      Sticky
                    </ToggleGroupItem>
                    <ToggleGroupItem value="scroll" aria-label="Scrolling navbar" className="flex-1">
                      Scroll
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>

                <Field>
                  <FieldLabel>Sidebar style</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    value={values.sidebar_variant}
                    onValueChange={onSidebarStyleChange}
                    className="w-full"
                  >
                    <ToggleGroupItem value="inset" aria-label="Inset sidebar" className="flex-1">
                      Inset
                    </ToggleGroupItem>
                    <ToggleGroupItem value="sidebar" aria-label="Classic sidebar" className="flex-1">
                      Sidebar
                    </ToggleGroupItem>
                    <ToggleGroupItem value="floating" aria-label="Floating sidebar" className="flex-1">
                      Floating
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>

                <Field>
                  <FieldLabel>Sidebar collapse mode</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    value={values.sidebar_collapsible}
                    onValueChange={onSidebarCollapseChange}
                    className="w-full"
                  >
                    <ToggleGroupItem value="icon" aria-label="Collapse to icons" className="flex-1">
                      Icon
                    </ToggleGroupItem>
                    <ToggleGroupItem value="offcanvas" aria-label="Collapse off-canvas" className="flex-1">
                      OffCanvas
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t">
              <p className="text-muted-foreground text-xs">Reset all theme and layout options back to defaults.</p>
              <Button type="button" variant="outline" size="sm" onClick={handleResetAppearance}>
                <RotateCcw data-icon="inline-start" />
                Restore defaults
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="flex flex-col gap-5">
          {accountError && (
            <Alert variant="destructive">
              <AlertTitle>Account unavailable</AlertTitle>
              <AlertDescription>{accountError}</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Profile details</CardTitle>
              <CardDescription>Manage how your account appears in the sidebar and menus.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {accountLoading ? (
                <div className="flex items-center gap-4">
                  <Skeleton className="size-14 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-56" />
                  </div>
                </div>
              ) : account ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setAvatarPreviewOpen(true)}
                        aria-label="Preview profile photo"
                        className="rounded-full transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <Avatar className="size-16">
                          <AvatarImage src={avatarSrc} alt={displayName} />
                          <AvatarFallback className="text-lg">{getInitials(displayName)}</AvatarFallback>
                        </Avatar>
                      </button>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-semibold text-base">{displayName}</p>
                          {account.emailConfirmed && (
                            <Badge variant="secondary">
                              <CheckCircle2 />
                              Verified
                            </Badge>
                          )}
                        </div>
                        <p className="truncate text-muted-foreground text-sm">{account.email}</p>
                        <p className="text-muted-foreground text-xs">
                          PNG, JPG, WebP, or GIF &middot; max {formatBytes(MAX_AVATAR_SIZE_BYTES)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="sr-only"
                        aria-label="Upload profile photo"
                        onChange={handleAvatarUpload}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={avatarBusy}
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        {avatarBusy ? <Spinner data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
                        {account.avatarUrl ? "Change photo" : "Upload photo"}
                      </Button>
                      {account.avatarUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={avatarBusy}
                          onClick={handleRemoveAvatar}
                        >
                          <Trash2 data-icon="inline-start" />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                  {avatarError && <FieldError>{avatarError}</FieldError>}
                  <Separator />
                  <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <dt className="text-muted-foreground text-xs">Account created</dt>
                      <dd className="font-medium tabular-nums">{formatTimestamp(account.createdAt)}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-muted-foreground text-xs">Last sign-in</dt>
                      <dd className="font-medium tabular-nums">{formatTimestamp(account.lastSignInAt)}</dd>
                    </div>
                  </dl>
                  <Separator />
                  <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
                    <FieldGroup className="grid gap-4 sm:grid-cols-2">
                      <Field data-invalid={Boolean(profileError) || undefined}>
                        <FieldLabel htmlFor="settings-display-name">Display name</FieldLabel>
                        <Input
                          id="settings-display-name"
                          value={fullName}
                          maxLength={80}
                          disabled={profileSaving}
                          aria-invalid={Boolean(profileError) || undefined}
                          onChange={(event) => {
                            setFullName(event.target.value);
                            if (profileError) setProfileError("");
                          }}
                        />
                        {profileError ? (
                          <FieldError>{profileError}</FieldError>
                        ) : (
                          <FieldDescription>Saved to your Supabase account metadata.</FieldDescription>
                        )}
                      </Field>

                      <Field data-disabled>
                        <FieldLabel htmlFor="settings-email">Email address</FieldLabel>
                        <Input id="settings-email" value={account.email} disabled readOnly />
                        <FieldDescription>Used to sign in to {APP_CONFIG.name}.</FieldDescription>
                      </Field>
                    </FieldGroup>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={profileSaving || fullName.trim() === account.fullName}>
                        {profileSaving && <Spinner data-icon="inline-start" />}
                        {profileSaving ? "Saving…" : "Save changes"}
                      </Button>
                    </div>
                  </form>
                </>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Change password</CardTitle>
              <CardDescription>Choose a strong password with at least 8 characters.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <Field data-invalid={Boolean(passwordError) || undefined}>
                    <FieldLabel htmlFor="settings-new-password">New password</FieldLabel>
                    <Input
                      id="settings-new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      disabled={passwordSaving}
                      aria-invalid={Boolean(passwordError) || undefined}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        if (passwordError) setPasswordError("");
                      }}
                    />
                    {passwordError ? (
                      <FieldError>{passwordError}</FieldError>
                    ) : (
                      <FieldDescription>Minimum 8 characters.</FieldDescription>
                    )}
                  </Field>

                  <Field data-invalid={Boolean(confirmError) || undefined}>
                    <FieldLabel htmlFor="settings-confirm-password">Confirm password</FieldLabel>
                    <Input
                      id="settings-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      disabled={passwordSaving}
                      aria-invalid={Boolean(confirmError) || undefined}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        if (confirmError) setConfirmError("");
                      }}
                    />
                    {confirmError && <FieldError>{confirmError}</FieldError>}
                  </Field>
                </FieldGroup>
                <div className="flex justify-end">
                  <Button type="submit" disabled={passwordSaving || !newPassword || !confirmPassword}>
                    {passwordSaving && <Spinner data-icon="inline-start" />}
                    {passwordSaving ? "Updating…" : "Update password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sessions</CardTitle>
              <CardDescription>Control where your account is currently signed in.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <p className="font-medium text-sm">This device</p>
                  <p className="text-muted-foreground text-xs">End your current session on this browser.</p>
                </div>
                <Button type="button" variant="outline" disabled={signingOut || signingOutAll} onClick={handleSignOut}>
                  {signingOut ? <Spinner data-icon="inline-start" /> : <LogOut data-icon="inline-start" />}
                  {signingOut ? "Signing out…" : "Log out"}
                </Button>
              </div>
              <Separator />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <p className="font-medium text-sm">All devices</p>
                  <p className="text-muted-foreground text-xs">
                    Sign out everywhere your account is active, including this browser.
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="destructive" disabled={signingOut || signingOutAll}>
                      Sign out all devices
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Sign out of all devices?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Every active session for this account will be revoked and you will need to sign in again.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        disabled={signingOutAll}
                        onClick={(event) => {
                          event.preventDefault();
                          void handleSignOutAll();
                        }}
                      >
                        {signingOutAll && <Spinner data-icon="inline-start" />}
                        {signingOutAll ? "Signing out…" : "Sign out all"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workspace" className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="size-4 text-primary" aria-hidden />
                File storage
              </CardTitle>
              <CardDescription>
                Private files stored in your Supabase Storage bucket (1 GB free tier quota).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {storageLoading ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-2 w-full" />
                </div>
              ) : storageError ? (
                <Alert variant="destructive">
                  <AlertDescription>{storageError}</AlertDescription>
                </Alert>
              ) : storage ? (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium tabular-nums">
                      {formatBytes(storage.usedBytes)} of {formatBytes(storage.quotaBytes)} used
                    </span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {storage.fileCount} {storage.fileCount === 1 ? "file" : "files"} &middot; max{" "}
                      {formatBytes(storage.maxFileSizeBytes)} / file
                    </span>
                  </div>
                  <Progress
                    value={Math.min(100, (storage.usedBytes / storage.quotaBytes) * 100)}
                    aria-label="Supabase Storage usage"
                  />
                </>
              ) : null}
            </CardContent>
            <CardFooter className="border-t">
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/files">
                  <HardDrive data-icon="inline-start" />
                  Manage files
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <Card className="vault-feature">
            <CardHeader>
              <CardTitle>Backup &amp; data export</CardTitle>
              <CardDescription>
                Download a private JSON snapshot of your tasks, notes, events, money entries, goals, habits, learning
                items, and weekly reviews.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex flex-wrap gap-2 border-t">
              <Button asChild size="sm">
                <a href="/dashboard/export" download>
                  <Download data-icon="inline-start" />
                  Download JSON
                </a>
              </Button>
              <Button asChild size="sm">
                <Link href="/dashboard/backup">
                  <Archive data-icon="inline-start" />
                  Open backup &amp; restore
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workspace defaults</CardTitle>
              <CardDescription>Active regional and tracking defaults used across My Vault.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Time zone</dt>
                  <dd className="font-medium">Asia/Kolkata (IST)</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Primary currency</dt>
                  <dd className="font-medium">INR (multi-currency supported)</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Week starts on</dt>
                  <dd className="font-medium">Monday</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Keyboard className="size-4 text-muted-foreground" aria-hidden />
                Keyboard shortcuts
              </CardTitle>
              <CardDescription>Navigate faster from anywhere in the dashboard.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-4 text-sm">
                <span>Quick search &amp; navigation</span>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>J</Kbd>
                  <span className="text-muted-foreground text-xs">or</span>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>J</Kbd>
                </KbdGroup>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About {APP_CONFIG.name}</CardTitle>
              <CardDescription>Application version and build details.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Application</dt>
                  <dd className="font-medium">{APP_CONFIG.name}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Version</dt>
                  <dd className="font-medium tabular-nums">v{APP_CONFIG.version}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-muted-foreground text-xs">Copyright</dt>
                  <dd className="font-medium">{APP_CONFIG.copyright}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={avatarPreviewOpen} onOpenChange={setAvatarPreviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Profile photo</DialogTitle>
            <DialogDescription>
              {displayName}
              {account?.email ? ` · ${account.email}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl border bg-muted/40 p-4">
            {account?.avatarUrl ? (
              <img
                src={account.avatarUrl}
                alt={displayName}
                className="max-h-[55vh] w-full rounded-lg object-contain"
              />
            ) : (
              <Avatar className="size-36">
                <AvatarFallback className="text-4xl">{getInitials(displayName)}</AvatarFallback>
              </Avatar>
            )}
          </div>
          <DialogFooter className="flex flex-wrap justify-between gap-2 sm:justify-between">
            {account?.avatarUrl ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={avatarBusy}
                onClick={async () => {
                  await handleRemoveAvatar();
                  setAvatarPreviewOpen(false);
                }}
              >
                <Trash2 data-icon="inline-start" />
                Remove
              </Button>
            ) : (
              <span />
            )}
            <Button type="button" size="sm" disabled={avatarBusy} onClick={() => avatarInputRef.current?.click()}>
              {avatarBusy ? <Spinner data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
              {account?.avatarUrl ? "Change photo" : "Upload photo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
