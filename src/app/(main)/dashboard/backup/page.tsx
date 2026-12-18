"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Preview = { counts: Record<string, number>; exportedAt: string };

export default function Page() {
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function restore() {
    if (!file || busy) return;
    if (file.size > 10 * 1024 * 1024) return setMessage("Choose a backup up to 10 MB.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/dashboard/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Vault-Restore": preview ? "confirm" : "preview" },
        body: file,
      });
      const result = await response.json();
      if (!response.ok) return setMessage(result.error);
      if (!preview) return setPreview(result);
      const count = Object.values(preview.counts).reduce((sum, n) => sum + n, 0);
      setMessage(`Restored ${result.added} records. Skipped ${count - result.added} existing records.`);
      setPreview(null);
      router.refresh();
    } catch {
      setMessage("Could not confirm the result. Sign in and retry. Existing records will be skipped.");
    } finally {
      setBusy(false);
    }
  }

  const action = preview ? "Confirm restore" : "Preview backup";
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="font-semibold text-2xl tracking-tight">Backup and restore</h1>
      <Card>
        <CardHeader>
          <CardTitle>Download a backup</CardTitle>
          <CardDescription>
            Includes projects, tasks, notes, calendar events and money entries. Store this unencrypted file privately.
            Account credentials and uploaded files are excluded.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <a href="/dashboard/export" download>
              Download JSON
            </a>
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Restore missing records</CardTitle>
          <CardDescription>
            Choose a backup from this account. Existing records stay unchanged, including edits made after export.
            Preview sends the file to My Vault for validation. Nothing is imported until you confirm.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel htmlFor="backup">JSON backup (up to 10 MB)</FieldLabel>
            <Input
              id="backup"
              type="file"
              accept=".json,application/json"
              disabled={busy}
              onChange={(event) => {
                setPreview(null);
                setMessage("");
                setFile(event.target.files?.[0] ?? null);
              }}
            />
          </Field>
          {preview && (
            <div className="space-y-2">
              <p>Exported {new Date(preview.exportedAt).toLocaleString()}</p>
              <dl className="divide-y">
                {Object.entries(preview.counts).map(([key, count]) => (
                  <div key={key} className="flex justify-between py-1">
                    <dt className="capitalize">{key.replace("_", " ")}</dt>
                    <dd>{count}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <Button disabled={!file || busy} onClick={restore}>
            {busy ? "Working…" : action}
          </Button>
          <p role="status">{message}</p>
        </CardContent>
      </Card>
    </div>
  );
}
