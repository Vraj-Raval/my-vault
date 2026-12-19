export const STORAGE_BUCKET = "private-files";
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (matches bucket file_size_limit)
export const STORAGE_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB free tier quota
export const FOLDER_PLACEHOLDER = ".emptyFolderPlaceholder";
export const AVATAR_FOLDER = ".avatar";
export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB profile photo limit
export const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export type VaultFileItem = {
  id: string;
  name: string;
  path: string;
  relativePath: string;
  size: number;
  mimeType: string;
  updatedAt: string | null;
};

export type VaultFolderItem = {
  name: string;
  relativePath: string;
};

export type StorageUsage = {
  usedBytes: number;
  fileCount: number;
  folderCount: number;
  quotaBytes: number;
  maxFileSizeBytes: number;
};

export type DirectoryListing = {
  folder: string;
  folders: VaultFolderItem[];
  files: VaultFileItem[];
  usage: StorageUsage;
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value >= 100 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

function stripControlChars(input: string): string {
  let output = "";
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 0x20 && code !== 0x7f) output += ch;
  }
  return output;
}

export function sanitizeSegment(raw: string): string {
  const cleaned = stripControlChars(raw.replaceAll("\\", " ").replaceAll("/", " ").replace(/\.\.+/g, "."))
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .replace(/\s+/g, " ");
  return cleaned.slice(0, 120);
}

export function sanitizeRelativeFolder(raw: string): string {
  if (!raw) return "";
  return raw
    .split("/")
    .map((part) => sanitizeSegment(part))
    .filter(Boolean)
    .join("/");
}

export function getFileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

export function isPreviewableImage(mimeType: string, name: string): boolean {
  if (mimeType.startsWith("image/")) return true;
  return ["png", "jpg", "jpeg", "gif", "webp", "avif", "svg"].includes(getFileExtension(name));
}

export function isPreviewablePdf(mimeType: string, name: string): boolean {
  return mimeType === "application/pdf" || getFileExtension(name) === "pdf";
}

export function formatTimestamp(value: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
