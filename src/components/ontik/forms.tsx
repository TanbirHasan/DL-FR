"use client";

import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { extractErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { channels, label, processRoles, skillStatuses, taskStatuses } from "@/lib/ontik";
import type { Entries, EntryType, Workspace } from "@/lib/ontik";
import { ontikApi, todayKey, useOntikMutation } from "./data";

export const selectClass =
  "h-9 w-full max-w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:opacity-60";

/* ------------------------------ Drawer ----------------------------------- */

/** Side drawer with a real <form>: labelled fields, inline error, Cancel and one primary action. */
export function Drawer({ open, onOpenChange, title, description, children, onSubmit, submitLabel = "Save", pending, error, width = "sm:max-w-lg" }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode;
  onSubmit: () => void; submitLabel?: string; pending?: boolean; error?: unknown; width?: string;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!pending) onOpenChange(next); }}>
      <SheetContent side="right" className={cn("flex w-full flex-col gap-0 p-0", width)}>
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="text-lg">{title}</SheetTitle>
          <SheetDescription>{description ?? "Fields marked * are required."}</SheetDescription>
        </SheetHeader>
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
          <SheetFooter className="mt-0 flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end">
            {error != null && <p role="alert" className="mr-auto self-center text-sm text-destructive">{extractErrorMessage(error)}</p>}
            <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" size="lg" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------ Fields ----------------------------------- */

export function FormField({ label: name, htmlFor, hint, error, required, children }: {
  label: string; htmlFor: string; hint?: string; error?: string; required?: boolean; children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {name}{required && <span aria-hidden="true" className="ml-0.5 text-destructive">*</span>}
      </label>
      {children}
      {hint && !error && <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

type Common = { label: string; value: string; onChange: (value: string) => void; hint?: string; error?: string; required?: boolean; placeholder?: string };

export function TextInput({ label: name, value, onChange, hint, error, required, placeholder, type = "text", step, maxLength }: Common & {
  type?: "text" | "url" | "number" | "date" | "datetime-local"; step?: string; maxLength?: number;
}) {
  const id = useId();
  return (
    <FormField label={name} htmlFor={id} hint={hint} error={error} required={required}>
      <Input id={id} type={type} step={step} value={value} maxLength={maxLength} placeholder={placeholder}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)} className="h-9" />
    </FormField>
  );
}

export function TextArea({ label: name, value, onChange, hint, error, required, placeholder, rows = 3 }: Common & { rows?: number }) {
  const id = useId();
  return (
    <FormField label={name} htmlFor={id} hint={hint} error={error} required={required}>
      <Textarea id={id} rows={rows} value={value} placeholder={placeholder} aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)} className="max-h-64 min-h-20" />
    </FormField>
  );
}

export function SelectInput({ label: name, value, onChange, hint, error, required, options, emptyLabel }: Omit<Common, "placeholder"> & {
  options: readonly (string | { value: string; label: string })[]; emptyLabel?: string;
}) {
  const id = useId();
  return (
    <FormField label={name} htmlFor={id} hint={hint} error={error} required={required}>
      <select id={id} value={value} className={selectClass} aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}>
        <option value="">{emptyLabel ?? (required ? "Choose an option" : "None")}</option>
        {options.map((option) => {
          const item = typeof option === "string" ? { value: option, label: label(option) } : option;
          return <option key={item.value} value={item.value}>{item.label}</option>;
        })}
      </select>
    </FormField>
  );
}

/** Add/remove rows editor used instead of raw JSON for every list field. */
export function RowsEditor<T>({ legend, rows, onChange, blank, addLabel, emptyText, children }: {
  legend: string; rows: T[]; onChange: (rows: T[]) => void; blank: () => T; addLabel: string; emptyText?: string;
  children: (row: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      {rows.length === 0 && <p className="rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">{emptyText ?? "Nothing added yet."}</p>}
      {rows.map((row, index) => (
        <div key={index} className="space-y-3 rounded-lg border bg-muted/20 p-3">
          {children(row, (patch) => onChange(rows.map((item, at) => (at === index ? { ...item, ...patch } : item))), index)}
          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${legend.toLowerCase()} ${index + 1}`}
              onClick={() => onChange(rows.filter((_, at) => at !== index))}>
              <Trash2 />Remove
            </Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="lg" onClick={() => onChange([...rows, blank()])}><Plus />{addLabel}</Button>
    </fieldset>
  );
}

/* ------------------------------ Entry editor ----------------------------- */

type Field = {
  name: string; label: string;
  type?: "textarea" | "date" | "datetime-local" | "number" | "url" | "lines" | "person" | "project";
  options?: readonly string[]; required?: boolean; defaultValue?: string; hint?: string;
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
    { name: "tagline", label: "Tagline", hint: "One line that says what the project is." },
    { name: "pm_name", label: "Project manager" },
    { name: "client_name", label: "Client" },
    { name: "stage", label: "Stage", options: ["Pre-sales", "Discovery", "Active", "On hold", "Done"] },
    { name: "priority", label: "Priority", options: ["low", "medium", "high"] },
    { name: "jira_key", label: "Jira key" },
    { name: "qa_hours", label: "QA hours", type: "number" },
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
    { name: "url", label: "Link", type: "url", required: true, hint: "Paste the address only. Do not include logins or passwords." },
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
    { name: "kind", label: "Lane", options: ["current", "next", "suggested"], defaultValue: "current", hint: "Current work, up next, or a suggestion for later." },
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
    { name: "body_markdown", label: "Brief in Markdown", type: "textarea", required: true, hint: "Use headings such as Done today, Team and projects now and Open items." },
  ] },
  process_steps: { title: "process step", fields: [
    { name: "step_no", label: "Step number", type: "number", required: true },
    { name: "title", label: "Title", required: true },
    { name: "owner_role", label: "Owner", options: processRoles, required: true },
    { name: "input_docs", label: "Inputs, one per line", type: "lines" },
    { name: "template_name", label: "Template" },
    { name: "drive_folder", label: "Drive folder" },
    { name: "checklist_ids", label: "Checklist IDs, one per line", type: "lines", hint: "For example QA-01" },
    { name: "notes", label: "Details", type: "textarea" },
  ] },
  questions: { title: "question", fields: [
    { name: "question", label: "Question", type: "textarea", required: true },
    { name: "person", label: "Ask who", type: "person" },
    { name: "project", label: "Project", type: "project" },
    { name: "status", label: "Status", options: ["open", "answered"], defaultValue: "open" },
    { name: "answer", label: "Answer", type: "textarea" },
  ] },
} satisfies Record<EntryType, { title: string; fields: readonly Field[] }>;

function localInputDate(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function initialValue(field: Field, value: unknown) {
  if (field.type === "datetime-local") return localInputDate(value ? new Date(String(value)) : new Date());
  if (field.type === "date") return value ? String(value).slice(0, 10) : field.required ? todayKey() : "";
  if (Array.isArray(value)) return value.join("\n");
  return String(value ?? field.defaultValue ?? "");
}

type EditorProps<K extends EntryType> = {
  type: K; entry?: Entries[K]; data: Workspace; defaults?: Record<string, string>;
  /** Overrides the default button text, e.g. "Ask a question". */
  buttonLabel?: string; variant?: "outline" | "default" | "ghost" | "secondary"; iconOnly?: boolean;
};

export function EntryEditor<K extends EntryType>(props: EditorProps<K>) {
  const { type, entry, buttonLabel, variant, iconOnly } = props;
  const [open, setOpen] = useState(false);
  const { title } = fieldSets[type] as { title: string };
  const text = buttonLabel ?? (entry ? "Edit" : `Add ${title}`);
  return (
    <>
      <Button type="button" variant={variant ?? (entry ? "ghost" : "outline")} size={iconOnly ? "icon" : "sm"}
        aria-label={entry || iconOnly ? `${entry ? "Edit" : text} ${title}` : undefined} onClick={() => setOpen(true)}>
        {entry ? <Pencil /> : <Plus />}{!iconOnly && text}
      </Button>
      {open && <EntryDrawer {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function EntryDrawer<K extends EntryType>({ type, entry, data, defaults, onClose }: EditorProps<K> & { onClose: () => void }) {
  const { title, fields } = fieldSets[type] as { title: string; fields: readonly Field[] };
  const source: Record<string, unknown> = { ...defaults, ...entry };
  if (entry) {
    source.person = data.people.find(({ id }) => id === source.person_id)?.name;
    source.shared_by = data.people.find(({ id }) => id === source.shared_by)?.name;
    source.project = data.projects.find(({ id }) => id === source.project_id)?.name;
  }
  const [values, setValues] = useState<Record<string, string>>(
    () => Object.fromEntries(fields.map((field) => [field.name, initialValue(field, source[field.name])])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useOntikMutation((payload: Record<string, unknown>) => ontikApi.saveEntry(type, payload, entry?.id), {
    success: `${title.charAt(0).toUpperCase()}${title.slice(1)} saved`, silentError: true, onSuccess: onClose,
  });

  function validate() {
    const next: Record<string, string> = {};
    for (const field of fields) {
      const raw = values[field.name].trim();
      if (field.required && !raw) next[field.name] = `${field.label} is required.`;
      else if (field.type === "url" && raw && !/^https?:\/\/\S+$/i.test(raw)) next[field.name] = "Enter a link that starts with http:// or https://.";
      else if (field.type === "number" && raw && !Number.isFinite(Number(raw))) next[field.name] = "Enter a number.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit() {
    if (!validate()) return;
    const payload = Object.fromEntries(fields.map((field) => {
      const raw = values[field.name].trim();
      let value: unknown = raw || null;
      if (field.type === "number" && raw) value = Number(raw);
      if (field.type === "lines") value = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      if (field.type === "datetime-local" && raw) {
        const previous = source[field.name];
        value = previous && raw === initialValue(field, previous) ? previous : new Date(raw).toISOString();
      }
      if (field.name === "source_ref" && !raw) value = `manual:${crypto.randomUUID()}`;
      return [field.name, value];
    }));
    save.mutate(payload);
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title={`${entry ? "Edit" : "Add"} ${title}`}
      onSubmit={submit} pending={save.isPending} error={save.error}>
      {fields.map((field) => {
        const common = {
          label: field.label, value: values[field.name], required: field.required, error: errors[field.name], hint: field.hint,
          onChange: (value: string) => setValues((current) => ({ ...current, [field.name]: value })),
        };
        const options = field.options ?? (field.type === "person" ? data.people.map(({ name }) => name)
          : field.type === "project" ? data.projects.map(({ name }) => name) : undefined);
        if (options) return <SelectInput key={field.name} {...common} options={options} />;
        if (field.type === "textarea" || field.type === "lines") {
          return <TextArea key={field.name} {...common} rows={field.name === "body_markdown" ? 10 : 3} />;
        }
        const inputType = field.type === "number" || field.type === "url" || field.type === "date" || field.type === "datetime-local" ? field.type : "text";
        return <TextInput key={field.name} {...common} type={inputType} step={field.type === "number" ? "any" : undefined} />;
      })}
    </Drawer>
  );
}
