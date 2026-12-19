"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";

import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  Download,
  Eye,
  FileArchive,
  FileAudio,
  FileCode2,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  FolderPlus,
  Grid2X2,
  HardDrive,
  List,
  MoreVertical,
  Pencil,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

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
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { createClient } from "@/lib/supabase/client";

import {
  createVaultFolder,
  deleteVaultFile,
  deleteVaultFolder,
  getFileSignedUrl,
  listVaultDirectory,
  prepareUpload,
  renameVaultFile,
} from "./_components/actions";
import {
  formatBytes,
  formatTimestamp,
  getFileExtension,
  isPreviewableImage,
  isPreviewablePdf,
  MAX_FILE_SIZE_BYTES,
  STORAGE_BUCKET,
  STORAGE_QUOTA_BYTES,
  type StorageUsage,
  type VaultFileItem,
  type VaultFolderItem,
} from "./_components/storage";

type ViewMode = "grid" | "list";
type FileKindFilter = "all" | "image" | "pdf" | "document" | "spreadsheet" | "archive" | "media" | "code";
type SortMode = "modified" | "name" | "size";
type DeleteTarget = { kind: "file"; item: VaultFileItem } | { kind: "folder"; item: VaultFolderItem };

const KIND_LABELS: Record<Exclude<FileKindFilter, "all"> | "other", string> = {
  image: "Image",
  pdf: "PDF",
  document: "Document",
  spreadsheet: "Spreadsheet",
  archive: "Archive",
  media: "Media",
  code: "Code",
  other: "File",
};

function classifyFile(file: VaultFileItem): Exclude<FileKindFilter, "all"> | "other" {
  const ext = getFileExtension(file.name);
  if (isPreviewableImage(file.mimeType, file.name)) return "image";
  if (isPreviewablePdf(file.mimeType, file.name)) return "pdf";
  if (["doc", "docx", "txt", "md", "rtf", "odt"].includes(ext)) return "document";
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return "spreadsheet";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";
  if (
    ["mp4", "mov", "webm", "mkv", "mp3", "wav", "m4a", "ogg"].includes(ext) ||
    file.mimeType.startsWith("video/") ||
    file.mimeType.startsWith("audio/")
  ) {
    return "media";
  }
  if (["js", "ts", "tsx", "jsx", "json", "css", "html", "py", "sql", "yaml", "yml"].includes(ext)) return "code";
  return "other";
}

function getFileIconComponent(file: VaultFileItem) {
  const kind = classifyFile(file);
  switch (kind) {
    case "image":
      return FileImage;
    case "pdf":
    case "document":
      return FileText;
    case "spreadsheet":
      return FileSpreadsheet;
    case "archive":
      return FileArchive;
    case "media":
      return file.mimeType.startsWith("audio/") || ["mp3", "wav", "m4a", "ogg"].includes(getFileExtension(file.name))
        ? FileAudio
        : FileVideo;
    case "code":
      return FileCode2;
    default:
      return FileIcon;
  }
}

export default function Page() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [folder, setFolder] = useState("");
  const [folders, setFolders] = useState<VaultFolderItem[]>([]);
  const [files, setFiles] = useState<VaultFileItem[]>([]);
  const [usage, setUsage] = useState<StorageUsage>({
    usedBytes: 0,
    fileCount: 0,
    folderCount: 0,
    quotaBytes: STORAGE_QUOTA_BYTES,
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<FileKindFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("modified");
  const [view, setView] = useState<ViewMode>("grid");

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [renameTarget, setRenameTarget] = useState<VaultFileItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState("");
  const [renaming, setRenaming] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [previewFile, setPreviewFile] = useState<VaultFileItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const loadDirectory = useCallback(async (targetFolder: string, showFullLoader = false) => {
    if (showFullLoader) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const result = await listVaultDirectory(targetFolder);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFolder(result.data.folder);
      setFolders(result.data.folders);
      setFiles(result.data.files);
      setUsage(result.data.usage);
    } catch {
      setError("Could not load your files. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory("", true);
  }, [loadDirectory]);

  const query = search.trim().toLowerCase();
  const visibleFolders = useMemo(
    () => (query ? folders.filter((item) => item.name.toLowerCase().includes(query)) : folders),
    [folders, query],
  );
  const visibleFiles = useMemo(() => {
    const filtered = files.filter((item) => {
      if (kindFilter !== "all" && classifyFile(item) !== kindFilter) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortMode) {
        case "size":
          return b.size - a.size || a.name.localeCompare(b.name);
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "") || a.name.localeCompare(b.name);
      }
    });
    return sorted;
  }, [files, kindFilter, query, sortMode]);

  const breadcrumbs = useMemo(() => (folder ? folder.split("/") : []), [folder]);
  const usedPercent = Math.min(100, (usage.usedBytes / usage.quotaBytes) * 100);

  const navigateTo = (target: string) => {
    setSearch("");
    setKindFilter("all");
    void loadDirectory(target, true);
  };

  const handleGoUp = () => {
    const parts = folder.split("/").filter(Boolean);
    parts.pop();
    navigateTo(parts.join("/"));
  };

  async function handleUploadSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    setUploading(true);
    const supabase = createClient();
    let uploadedCount = 0;

    try {
      for (let index = 0; index < selected.length; index += 1) {
        const file = selected[index];
        setUploadStatus(`Uploading ${index + 1} of ${selected.length}: ${file.name}`);

        const prepared = await prepareUpload({
          folder,
          fileName: file.name,
          fileSize: file.size,
        });
        if (!prepared.ok) {
          toast.error(`${file.name}: ${prepared.error}`);
          continue;
        }

        const { error: uploadError } = await supabase.storage.from(STORAGE_BUCKET).upload(prepared.data.path, file, {
          cacheControl: "3600",
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });

        if (uploadError) {
          if (uploadError.message.toLowerCase().includes("already exists")) {
            toast.error(`${file.name}: A file with this name already exists in this folder.`);
          } else {
            toast.error(`${file.name}: ${uploadError.message}`);
          }
          continue;
        }

        uploadedCount += 1;
      }

      if (uploadedCount > 0) {
        toast.success(`Uploaded ${uploadedCount} ${uploadedCount === 1 ? "file" : "files"}.`);
        await loadDirectory(folder);
      }
    } catch {
      toast.error("Upload failed. Please check your connection and try again.");
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  }

  async function handleCreateFolder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setNewFolderError("Enter a folder name.");
      return;
    }

    setCreatingFolder(true);
    setNewFolderError("");
    try {
      const result = await createVaultFolder({ parentFolder: folder, name: trimmed });
      if (!result.ok) {
        setNewFolderError(result.error);
        return;
      }
      setNewFolderOpen(false);
      setNewFolderName("");
      toast.success("Folder created.");
      await loadDirectory(folder);
    } catch {
      setNewFolderError("Could not create folder. Please try again.");
    } finally {
      setCreatingFolder(false);
    }
  }

  function openRename(item: VaultFileItem) {
    setRenameTarget(item);
    setRenameValue(item.name);
    setRenameError("");
  }

  async function handleRenameSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError("Enter a file name.");
      return;
    }

    setRenaming(true);
    setRenameError("");
    try {
      const result = await renameVaultFile({ relativePath: renameTarget.relativePath, newName: trimmed });
      if (!result.ok) {
        setRenameError(result.error);
        return;
      }
      setRenameTarget(null);
      toast.success("File renamed.");
      await loadDirectory(folder);
    } catch {
      setRenameError("Could not rename file. Please try again.");
    } finally {
      setRenaming(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "file") {
        const result = await deleteVaultFile(deleteTarget.item.relativePath);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(`Deleted ${deleteTarget.item.name}.`);
      } else {
        const result = await deleteVaultFolder(deleteTarget.item.relativePath);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(`Deleted folder ${deleteTarget.item.name}.`);
      }
      setDeleteTarget(null);
      await loadDirectory(folder);
    } catch {
      toast.error("Could not delete item. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleDownload(item: VaultFileItem) {
    try {
      const result = await getFileSignedUrl(item.relativePath, { download: true });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const anchor = document.createElement("a");
      anchor.href = result.data.url;
      anchor.download = result.data.fileName;
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      toast.error("Could not download file. Please try again.");
    }
  }

  async function handlePreview(item: VaultFileItem) {
    setPreviewFile(item);
    setPreviewUrl("");
    setPreviewError("");
    setPreviewLoading(true);
    try {
      const result = await getFileSignedUrl(item.relativePath);
      if (!result.ok) {
        setPreviewError(result.error);
        return;
      }
      setPreviewUrl(result.data.url);
    } catch {
      setPreviewError("Could not generate preview link.");
    } finally {
      setPreviewLoading(false);
    }
  }

  const renderFileMenu = (item: VaultFileItem) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${item.name}`}>
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => void handlePreview(item)}>
            <Eye />
            Preview
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void handleDownload(item)}>
            <Download />
            Download
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openRename(item)}>
            <Pencil />
            Rename
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget({ kind: "file", item })}>
          <Trash2 />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="sr-only"
        aria-label="Choose files to upload"
        onChange={handleUploadSelection}
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl leading-none tracking-tight">My files</h1>
          <p className="text-muted-foreground text-sm">
            {usage.folderCount} {usage.folderCount === 1 ? "folder" : "folders"} &middot; {usage.fileCount}{" "}
            {usage.fileCount === 1 ? "file" : "files"} &middot; {formatBytes(usage.usedBytes)} of{" "}
            {formatBytes(usage.quotaBytes)} used
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={() => {
              setNewFolderName("");
              setNewFolderError("");
              setNewFolderOpen(true);
            }}
          >
            <FolderPlus data-icon="inline-start" />
            New folder
          </Button>
          <Button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
            {uploading ? <Spinner data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
            {uploading ? "Uploading…" : "Upload"}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <HardDrive className="size-3.5 text-primary" aria-hidden />
          <span className="font-medium text-foreground">Private storage</span>
          <span>&middot;</span>
          <span className="tabular-nums">Max {formatBytes(usage.maxFileSizeBytes)} / file</span>
        </div>
        <Progress value={usedPercent} className="min-w-28 flex-1" aria-label="Storage quota used" />
        <div className="flex items-center gap-3">
          <span className="font-medium tabular-nums">{usedPercent.toFixed(usedPercent < 10 ? 1 : 0)}%</span>
          <Link href="/dashboard/settings" className="text-primary underline-offset-4 hover:underline">
            Settings
          </Link>
        </div>
      </div>

      {uploadStatus && (
        <Alert>
          <Spinner />
          <AlertTitle>Uploading</AlertTitle>
          <AlertDescription>{uploadStatus}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Storage error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="vault-toolbar">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <InputGroup className="md:max-w-lg">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search files and folders..."
              aria-label="Search files and folders"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
          <div className="flex flex-1 flex-wrap items-center gap-2 xl:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing || loading}
              onClick={() => void loadDirectory(folder)}
            >
              <RefreshCw data-icon="inline-start" className={refreshing ? "animate-spin" : undefined} />
              Refresh
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <SlidersHorizontal data-icon="inline-start" />
                  Filter &amp; sort
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <SlidersHorizontal />
                      File type
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent sideOffset={8}>
                      <DropdownMenuGroup>
                        <DropdownMenuRadioGroup
                          value={kindFilter}
                          onValueChange={(value) => setKindFilter(value as FileKindFilter)}
                        >
                          <DropdownMenuRadioItem value="all">All types</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="image">Image</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="pdf">PDF</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="document">Document</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="spreadsheet">Spreadsheet</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="archive">Archive</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="media">Media</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="code">Code</DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                      </DropdownMenuGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <ArrowUpDown />
                      Sort by
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent sideOffset={8}>
                      <DropdownMenuGroup>
                        <DropdownMenuRadioGroup
                          value={sortMode}
                          onValueChange={(value) => setSortMode(value as SortMode)}
                        >
                          <DropdownMenuRadioItem value="modified">Last modified</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
                          <DropdownMenuRadioItem value="size">File size</DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                      </DropdownMenuGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <section className="rounded-xl border bg-primary/5 p-4 md:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {folder && (
                <Button type="button" variant="outline" size="icon-sm" aria-label="Parent folder" onClick={handleGoUp}>
                  <ArrowLeft />
                </Button>
              )}
              <h2 className="text-lg font-medium">Folders</h2>
              {folder && (
                <Breadcrumb className="ml-1 min-w-0 overflow-x-auto">
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <button type="button" onClick={() => navigateTo("")}>
                          Root
                        </button>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    {breadcrumbs.map((segment, index) => {
                      const target = breadcrumbs.slice(0, index + 1).join("/");
                      const isLast = index === breadcrumbs.length - 1;
                      return (
                        <Fragment key={target}>
                          <BreadcrumbSeparator />
                          <BreadcrumbItem>
                            {isLast ? (
                              <BreadcrumbPage>{segment}</BreadcrumbPage>
                            ) : (
                              <BreadcrumbLink asChild>
                                <button type="button" onClick={() => navigateTo(target)}>
                                  {segment}
                                </button>
                              </BreadcrumbLink>
                            )}
                          </BreadcrumbItem>
                        </Fragment>
                      );
                    })}
                  </BreadcrumbList>
                </Breadcrumb>
              )}
            </div>
            <span className="text-muted-foreground text-sm">
              {visibleFolders.length} {visibleFolders.length === 1 ? "folder" : "folders"}
            </span>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {["a", "b", "c", "d"].map((key) => (
                <Skeleton key={key} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : visibleFolders.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {visibleFolders.map((item) => (
                <Card key={item.relativePath} size="sm" className="vault-lift">
                  <CardHeader>
                    <button
                      type="button"
                      onClick={() => navigateTo(item.relativePath)}
                      className="flex min-w-0 items-center gap-2 text-left focus-visible:outline-none"
                    >
                      <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                        <Folder className="size-4.5" aria-hidden />
                      </div>
                      <div className="flex min-w-0 flex-col gap-1">
                        <CardTitle className="truncate leading-none">{item.name}</CardTitle>
                        <CardDescription className="truncate text-xs">Open folder</CardDescription>
                      </div>
                    </button>
                    <CardAction>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${item.name}`}>
                            <MoreVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuItem onSelect={() => navigateTo(item.relativePath)}>
                              <FolderOpen />
                              Open folder
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setDeleteTarget({ kind: "folder", item })}
                            >
                              <Trash2 />
                              Delete folder
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Clock className="size-3.5" aria-hidden />
                      <span>Private folder</span>
                    </div>
                    <span className="truncate">{folder ? folder : "Root"}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Empty className="min-h-32 bg-card">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Folder />
                </EmptyMedia>
                <EmptyTitle>{query ? "No matching folders" : "No folders yet"}</EmptyTitle>
                <EmptyDescription>
                  {query ? "Try a different search term." : "Create a folder to organize your files."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-medium">{folder ? breadcrumbs[breadcrumbs.length - 1] : "All files"}</h2>
            {kindFilter !== "all" && <Badge variant="secondary">{KIND_LABELS[kindFilter]}</Badge>}
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={view}
            aria-label="File view"
            onValueChange={(value) => {
              if (value === "grid" || value === "list") setView(value);
            }}
          >
            <ToggleGroupItem value="grid">
              <Grid2X2 />
              Grid View
            </ToggleGroupItem>
            <ToggleGroupItem value="list">
              <List />
              List View
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {["a", "b", "c", "d"].map((key) => (
              <Skeleton key={key} className="h-52 w-full rounded-xl" />
            ))}
          </div>
        ) : visibleFiles.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderOpen />
              </EmptyMedia>
              <EmptyTitle>{query || kindFilter !== "all" ? "No matching files" : "No files in this folder"}</EmptyTitle>
              <EmptyDescription>
                {query || kindFilter !== "all"
                  ? "Adjust your search or file type filter."
                  : `Upload documents, receipts, or images up to ${formatBytes(usage.maxFileSizeBytes)} each.`}
              </EmptyDescription>
            </EmptyHeader>
            {!query && kindFilter === "all" && (
              <EmptyContent className="flex-row justify-center">
                <Button type="button" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload data-icon="inline-start" />
                  Upload files
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : view === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {visibleFiles.map((item) => {
              const Icon = getFileIconComponent(item);
              const kind = classifyFile(item);

              return (
                <Card key={item.relativePath} size="sm" className="group/file vault-lift">
                  <CardContent>
                    <button
                      type="button"
                      onClick={() => void handlePreview(item)}
                      className="bg-muted/50 relative flex h-36 w-full items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <Icon className="text-muted-foreground size-12" aria-hidden="true" />
                      <div className="text-muted-foreground absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 text-xs">
                        <span>{KIND_LABELS[kind]}</span>
                        <span className="tabular-nums">{formatBytes(item.size)}</span>
                      </div>
                    </button>
                  </CardContent>
                  <CardHeader>
                    <button
                      type="button"
                      onClick={() => void handlePreview(item)}
                      className="min-w-0 text-left focus-visible:outline-none"
                    >
                      <CardTitle className="truncate">{item.name}</CardTitle>
                    </button>
                    <CardDescription className="truncate">Modified {formatTimestamp(item.updatedAt)}</CardDescription>
                    <CardAction>{renderFileMenu(item)}</CardAction>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-0">Name</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden lg:table-cell">Modified</TableHead>
                <TableHead className="hidden sm:table-cell">Size</TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleFiles.map((item) => {
                const Icon = getFileIconComponent(item);
                const kind = classifyFile(item);

                return (
                  <TableRow key={item.relativePath}>
                    <TableCell className="pl-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <Icon className="text-muted-foreground size-5 shrink-0" aria-hidden />
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto max-w-72 justify-start px-0"
                          onClick={() => void handlePreview(item)}
                        >
                          <span className="truncate">{item.name}</span>
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{KIND_LABELS[kind]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden tabular-nums lg:table-cell">
                      {formatTimestamp(item.updatedAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden tabular-nums sm:table-cell">
                      {formatBytes(item.size)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Download ${item.name}`}
                          onClick={() => void handleDownload(item)}
                        >
                          <Download />
                        </Button>
                        {renderFileMenu(item)}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create folder</DialogTitle>
            <DialogDescription>
              {folder ? `Create a subfolder inside "${folder}".` : "Create a new folder at the root of your storage."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateFolder} className="flex flex-col gap-4">
            <FieldGroup>
              <Field data-invalid={Boolean(newFolderError) || undefined}>
                <FieldLabel htmlFor="new-folder-name">Folder name</FieldLabel>
                <Input
                  id="new-folder-name"
                  placeholder="Receipts"
                  value={newFolderName}
                  maxLength={120}
                  disabled={creatingFolder}
                  aria-invalid={Boolean(newFolderError) || undefined}
                  onChange={(event) => {
                    setNewFolderName(event.target.value);
                    if (newFolderError) setNewFolderError("");
                  }}
                />
                {newFolderError ? (
                  <FieldError>{newFolderError}</FieldError>
                ) : (
                  <FieldDescription>Slashes and special control characters are removed automatically.</FieldDescription>
                )}
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewFolderOpen(false)} disabled={creatingFolder}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingFolder}>
                {creatingFolder && <Spinner data-icon="inline-start" />}
                {creatingFolder ? "Creating…" : "Create folder"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(renameTarget)} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename file</DialogTitle>
            <DialogDescription>Keep the file extension so previews and downloads work correctly.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} className="flex flex-col gap-4">
            <FieldGroup>
              <Field data-invalid={Boolean(renameError) || undefined}>
                <FieldLabel htmlFor="rename-file-input">File name</FieldLabel>
                <Input
                  id="rename-file-input"
                  value={renameValue}
                  maxLength={120}
                  disabled={renaming}
                  aria-invalid={Boolean(renameError) || undefined}
                  onChange={(event) => {
                    setRenameValue(event.target.value);
                    if (renameError) setRenameError("");
                  }}
                />
                {renameError && <FieldError>{renameError}</FieldError>}
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenameTarget(null)} disabled={renaming}>
                Cancel
              </Button>
              <Button type="submit" disabled={renaming}>
                {renaming && <Spinner data-icon="inline-start" />}
                {renaming ? "Saving…" : "Rename"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(previewFile)}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewFile(null);
            setPreviewUrl("");
            setPreviewError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{previewFile?.name ?? "Preview"}</DialogTitle>
            <DialogDescription className="tabular-nums">
              {previewFile ? `${formatBytes(previewFile.size)} · ${formatTimestamp(previewFile.updatedAt)}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-64 flex-col items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
            {previewLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Spinner />
                Loading secure preview…
              </div>
            ) : previewError ? (
              <Alert variant="destructive" className="m-4 max-w-md">
                <AlertTitle>Preview unavailable</AlertTitle>
                <AlertDescription>{previewError}</AlertDescription>
              </Alert>
            ) : previewFile && previewUrl && isPreviewableImage(previewFile.mimeType, previewFile.name) ? (
              <img src={previewUrl} alt={previewFile.name} className="max-h-[65vh] w-auto object-contain" />
            ) : previewFile && previewUrl && isPreviewablePdf(previewFile.mimeType, previewFile.name) ? (
              <iframe src={previewUrl} title={previewFile.name} className="h-[65vh] w-full border-0" />
            ) : (
              <div className="flex flex-col items-center gap-3 p-6 text-center">
                <FileIcon className="size-8 text-muted-foreground" aria-hidden />
                <p className="text-muted-foreground text-sm">
                  Inline preview is not available for this file type. Download it to open locally.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            {previewFile && (
              <Button type="button" onClick={() => void handleDownload(previewFile)}>
                <Download data-icon="inline-start" />
                Download
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteTarget?.kind === "folder" ? "Delete folder and contents?" : "Delete file?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.kind === "folder"
                ? `This permanently deletes "${deleteTarget.item.name}" and every file inside it from Supabase Storage.`
                : `This permanently deletes "${deleteTarget?.item.name ?? ""}" from Supabase Storage.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
            >
              {deleting && <Spinner data-icon="inline-start" />}
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
