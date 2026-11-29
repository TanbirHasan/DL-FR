"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ClipboardCheck, FolderOpen, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { processRoles } from "@/lib/ontik";
import type { Step, Workspace } from "@/lib/ontik";
import { Avatar, Card, Chip, EmptyState, ExternalText, LinkChip, Page, PageHeader, StatusBadge, toneClass } from "../ds";
import type { Tone } from "../ds";
import { EntryEditor } from "../forms";

/** A step is "Ready" once it names an owner, a template, a Drive location and a checklist, and its notes are written. */
function stepStatus(step: Step): { tone: Tone; text: string; missing: string[] } {
  const missing: string[] = [];
  if (!step.template_name) missing.push("template");
  if (!step.drive_folder) missing.push("Drive folder");
  if (step.checklist_ids.length === 0) missing.push("checklist");
  if (!step.notes || /^placeholder/i.test(step.notes)) missing.push("details");
  return missing.length === 0 ? { tone: "success", text: "Ready", missing } : { tone: "warning", text: "Needs details", missing };
}

export function Process({ data }: { data: Workspace }) {
  const [role, setRole] = useState("");
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const steps = useMemo(() => data.process_steps.filter(({ owner_role }) => !role || owner_role === role), [data.process_steps, role]);

  const toggle = (id: string) => setOpenIds((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const allOpen = steps.length > 0 && steps.every(({ id }) => openIds.has(id));

  return (
    <Page>
      <PageHeader
        title="QA process flow"
        subtitle="Each step, who owns it, where its files live and which checklist applies."
        actions={<EntryEditor type="process_steps" data={data} variant="default" buttonLabel="Add step" />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by owner" className="flex flex-wrap gap-2">
          {["", ...processRoles].map((name) => (
            <button
              key={name || "all"}
              type="button"
              aria-pressed={role === name}
              onClick={() => setRole(name)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                role === name ? toneClass.accent : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {name || "All owners"}
            </button>
          ))}
        </div>
        {steps.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setOpenIds(allOpen ? new Set() : new Set(steps.map(({ id }) => id)))}>
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        )}
      </div>

      {steps.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No process steps" message={role ? "No steps are owned by this role." : "Add the first step of the QA process."}
          action={<EntryEditor type="process_steps" data={data} variant="default" buttonLabel="Add step" />} />
      ) : (
        <ol className="space-y-0">
          {steps.map((step, index) => (
            <StepRow key={step.id} step={step} data={data} open={openIds.has(step.id)} onToggle={() => toggle(step.id)} last={index === steps.length - 1} />
          ))}
        </ol>
      )}
    </Page>
  );
}

function StepRow({ step, data, open, onToggle, last }: { step: Step; data: Workspace; open: boolean; onToggle: () => void; last: boolean }) {
  const status = stepStatus(step);
  const panelId = `step-${step.id}`;
  const needles = [step.template_name, ...step.input_docs].filter((value): value is string => !!value).map((value) => value.toLowerCase());
  const files = data.documents.filter(({ title }) => needles.some((needle) => title.toLowerCase().includes(needle)));
  const folderIsLink = !!step.drive_folder && /^https?:\/\//i.test(step.drive_folder);

  return (
    <li className="relative flex gap-4 pb-4 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute top-11 bottom-0 left-[19px] w-px bg-border" />}
      <span className={cn("relative z-[1] mt-3 inline-flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums", toneClass[status.tone])}>
        {step.step_no}
      </span>
      <Card as="div" className="min-w-0 flex-1 p-0">
        <div className="flex items-start gap-2 p-4">
          <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle}
            className="flex min-w-0 flex-1 items-start justify-between gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="min-w-0 space-y-2">
              <span className="block text-base font-semibold tracking-tight">{step.title}</span>
              <span className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Avatar name={step.owner_role} size="sm" />{step.owner_role}</span>
                <StatusBadge value={status.text} tone={status.tone} />
                {step.checklist_ids.map((id) => <Chip key={id} tone="info" className="tabular-nums"><ListChecks className="size-3" aria-hidden="true" />{id}</Chip>)}
              </span>
            </span>
            <ChevronDown className={cn("mt-1 size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
            <span className="sr-only">{open ? "Collapse" : "Expand"} step {step.step_no}</span>
          </button>
          <EntryEditor type="process_steps" data={data} entry={step} />
        </div>
        {open && (
          <div id={panelId} className="space-y-4 border-t p-4 text-sm">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-xs font-medium text-muted-foreground">Inputs</dt><dd className="mt-1">{step.input_docs.length ? step.input_docs.join(", ") : "None listed"}</dd></div>
              <div><dt className="text-xs font-medium text-muted-foreground">Template</dt><dd className="mt-1">{step.template_name ?? "None"}</dd></div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">Drive location</dt>
                <dd className="mt-1">
                  {!step.drive_folder ? "Not set" : folderIsLink ? <ExternalText href={step.drive_folder}>Open folder</ExternalText>
                    : <span className="inline-flex items-center gap-1.5"><FolderOpen className="size-4 text-muted-foreground" aria-hidden="true" />{step.drive_folder}</span>}
                </dd>
              </div>
            </dl>
            {files.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Linked files</p>
                <div className="flex flex-wrap gap-2">{files.map((file) => <LinkChip key={file.id} url={file.url} title={file.title} />)}</div>
              </div>
            )}
            {step.notes && <p className="whitespace-pre-wrap leading-6 text-muted-foreground">{step.notes}</p>}
            {status.missing.length > 0 && <p className="text-xs text-muted-foreground">Still to add: {status.missing.join(", ")}.</p>}
          </div>
        )}
      </Card>
    </li>
  );
}
