"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiClient, extractErrorMessage } from "@/lib/api/client";
import { channels, label, processRoles, skillStatuses, taskStatuses } from "@/lib/ontik";
import type { Entries, EntryType, Workspace } from "@/lib/ontik";

type Field = {
  name: string;
  label: string;
  type?: "textarea" | "date" | "datetime-local" | "number" | "url" | "lines" | "person" | "project";
  options?: readonly string[];
  required?: boolean;
  defaultValue?: string;
};

const fieldSets = {
  people: { title: "person", fields: [
    { name: "name", label: "Name", required: true },
    { name: "role", label: "Role" },
    { name: "channel", label: "Usual channel", options: channels },
    { name: "notes", label: "Notes", type: "textarea" },
  ] },
  projects: { title: "project", fields: [
    { name: "name", label: "Name", required: true },
    { name: "pm_name", label: "Project manager" },
    { name: "status", label: "Status" },
    { name: "jira_key", label: "Jira key" },
    { name: "qa_hours", label: "QA hours", type: "number" },
    { name: "summary", label: "Summary", type: "textarea" },
  ] },
  conversations: { title: "conversation", fields: [
    { name: "person", label: "Person", type: "person", required: true },
    { name: "project", label: "Project", type: "project" },
    { name: "date", label: "Date and time", type: "datetime-local", required: true },
    { name: "channel", label: "Channel", options: channels, defaultValue: "meeting", required: true },
    { name: "summary", label: "Summary", type: "textarea", required: true },
    { name: "instruction", label: "My instruction", type: "textarea" },
    { name: "next_step", label: "Suggested next step", type: "textarea" },
    { name: "open_question", label: "Open question", type: "textarea" },
    { name: "source_ref", label: "Source link or reference" },
  ] },
  documents: { title: "document", fields: [
    { name: "title", label: "Title", required: true },
    { name: "url", label: "Link", type: "url", required: true },
    { name: "shared_by", label: "Shared by", type: "person", required: true },
    { name: "project", label: "Project", type: "project" },
    { name: "date", label: "Date and time", type: "datetime-local", required: true },
    { name: "note", label: "Note", type: "textarea" },
  ] },
  tasks: { title: "task", fields: [
    { name: "title", label: "Title", required: true },
    { name: "person", label: "Assigned to", type: "person", required: true },
    { name: "project", label: "Project", type: "project" },
    { name: "status", label: "Status", options: taskStatuses, defaultValue: "open", required: true },
    { name: "assigned_date", label: "Assigned date", type: "date", required: true },
    { name: "due_date", label: "Due date", type: "date" },
    { name: "note", label: "Note", type: "textarea" },
  ] },
  skills: { title: "skill", fields: [
    { name: "skill", label: "Skill", required: true },
    { name: "person", label: "Person", type: "person", required: true },
    { name: "status", label: "Status", options: skillStatuses, defaultValue: "assigned", required: true },
    { name: "date", label: "Date", type: "date", required: true },
    { name: "note", label: "Note", type: "textarea" },
  ] },
  jira_tickets: { title: "Jira ticket", fields: [
    { name: "key", label: "Jira key", required: true },
    { name: "title", label: "Title", required: true },
    { name: "status", label: "Status", required: true },
    { name: "project", label: "Project", type: "project" },
    { name: "assignee", label: "Assignee" },
    { name: "updated_at", label: "Last updated", type: "datetime-local", required: true },
    { name: "url", label: "Link", type: "url", required: true },
  ] },
  digests: { title: "brief", fields: [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "kind", label: "Run", options: ["night", "morning"], defaultValue: "night", required: true },
    { name: "body_markdown", label: "Brief in Markdown", type: "textarea", required: true },
  ] },
  process_steps: { title: "process step", fields: [
    { name: "step_no", label: "Step number", type: "number", required: true },
    { name: "title", label: "Title", required: true },
    { name: "owner_role", label: "Owner", options: processRoles, required: true },
    { name: "input_docs", label: "Inputs, one per line", type: "lines" },
    { name: "template_name", label: "Template" },
    { name: "drive_folder", label: "Drive folder" },
    { name: "checklist_ids", label: "Checklist IDs, one per line", type: "lines" },
    { name: "notes", label: "Details", type: "textarea" },
  ] },
} satisfies Record<EntryType, { title: string; fields: readonly Field[] }>;

export const selectClass = "h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function localInputDate(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function initialValue(field: Field, value: unknown) {
  if (field.type === "datetime-local") return localInputDate(value ? new Date(String(value)) : new Date());
  if (field.type === "date") return value ? String(value).slice(0, 10)
    : field.required ? localInputDate(new Date()).slice(0, 10) : "";
  if (Array.isArray(value)) return value.join("\n");
  return String(value ?? field.defaultValue ?? "");
}

export function EntryEditor<K extends EntryType>({ type, entry, data, defaults }: {
  type: K; entry?: Entries[K]; data: Workspace; defaults?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const path = `/ontik/workspace/entries/${type}`;
      if (entry) await apiClient.put(`${path}/${entry.id}`, payload);
      else await apiClient.post(path, payload);
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["ontik"] });
      setOpen(false);
    },
  });
  const { title, fields } = fieldSets[type] as { title: string; fields: readonly Field[] };
  const values: Record<string, unknown> = { ...defaults, ...entry };
  if (entry) {
    values.person = data.people.find(({ id }) => id === values.person_id)?.name;
    values.shared_by = data.people.find(({ id }) => id === values.shared_by)?.name;
    values.project = data.projects.find(({ id }) => id === values.project_id)?.name;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(fields.map((field) => {
      const raw = String(form.get(field.name) ?? "").trim();
      let value: unknown = raw || null;
      if (field.type === "number" && raw) value = Number(raw);
      if (field.type === "lines") value = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      if (field.type === "datetime-local" && raw) {
        const previous = values[field.name];
        value = previous && raw === initialValue(field, previous) ? previous : new Date(raw).toISOString();
      }
      if (field.name === "source_ref" && !raw) value = `manual:${crypto.randomUUID()}`;
      return [field.name, value];
    }));
    save.mutate(payload);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!save.isPending) { save.reset(); setOpen(next); } }}>
      <DialogTrigger asChild>
        <Button variant={entry ? "ghost" : "outline"} size="sm" aria-label={entry ? `Edit ${title}` : undefined}>
          {entry ? <Pencil /> : <Plus />}{entry ? "Edit" : `Add ${title}`}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{entry ? "Edit" : "Add"} {title}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          {fields.map((field) => {
            const options = field.options ?? (field.type === "person" ? data.people.map(({ name }) => name)
              : field.type === "project" ? data.projects.map(({ name }) => name) : undefined);
            const id = `ontik-field-${field.name}`;
            const common = { id, name: field.name, defaultValue: initialValue(field, values[field.name]), required: field.required };
            return (
              <div key={field.name} className="grid gap-2">
                <Label htmlFor={id}>{field.label}</Label>
                {options ? (
                  <select {...common} className={selectClass}>
                    <option value="">{field.required ? "Choose an option" : "None"}</option>
                    {options.map((option) => <option key={option} value={option}>{label(option)}</option>)}
                  </select>
                ) : field.type === "textarea" || field.type === "lines" ? (
                  <Textarea {...common} rows={field.name === "body_markdown" ? 8 : 3} />
                ) : (
                  <Input {...common} type={field.type} step={field.name === "qa_hours" ? "any" : undefined} />
                )}
              </div>
            );
          })}
          {save.isError && <p role="alert" className="text-sm text-destructive">{extractErrorMessage(save.error)}</p>}
          <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TrainingIdeas({ ideas }: { ideas: string }) {
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: async (value: string) => apiClient.put("/ontik/workspace/training-ideas", { ideas: value }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["ontik"] }),
  });
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      save.mutate(String(new FormData(event.currentTarget).get("ideas") ?? ""));
    }}>
      <Textarea name="ideas" aria-label="Ideas for next task" defaultValue={ideas} maxLength={4000}
        onChange={() => { if (!save.isPending) save.reset(); }} disabled={save.isPending} rows={4} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save ideas"}</Button>
        {save.isSuccess && <span role="status" className="flex items-center gap-1 text-sm"><Check className="size-4" /> Saved</span>}
        {save.isError && <span role="alert" className="text-sm text-destructive">{extractErrorMessage(save.error)}</span>}
      </div>
    </form>
  );
}
