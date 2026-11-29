"use client";

import { ChevronDown, ClipboardCheck, FileCheck2, Pencil, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/ontik";
import { ownerNames, progressStats, progressStatuses } from "@/lib/qa-process";
import type { FrameworkStep, ProcessDocument, ProcessFramework, ProcessProgress, ProcessStatus, ProgressMap } from "@/lib/qa-process";
import { Card, Chip, EmptyState, ExternalText, SectionHeader, StatusBadge } from "../../ds";
import { TemplateChip } from "./templates";

export function ProgressSummary({ steps, progress, title, compact = false }: {
  steps: string[]; progress: ProgressMap; title: string; compact?: boolean;
}) {
  const { counts, applicable, percent } = progressStats(steps, progress);
  return (
    <div className={cn("space-y-2", !compact && "space-y-3")} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-xs font-medium text-muted-foreground">
          {applicable ? `${counts.done} of ${applicable} applicable steps done` : "No applicable steps"}
        </span>
        <span className={cn("font-semibold tabular-nums text-foreground", compact ? "text-sm" : "text-2xl")}>{percent}%</span>
      </div>
      <div role="progressbar" aria-label={title} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
        aria-valuetext={`${counts.done} of ${applicable} applicable steps done`}
        className={cn("overflow-hidden rounded-full bg-muted", compact ? "h-1.5" : "h-2")}>
        <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      {!compact && <div className="flex flex-wrap gap-1.5">
        {(Object.keys(progressStatuses) as ProcessStatus[]).map((status) => (
          <Chip key={status} tone={progressStatuses[status].tone} className="tabular-nums">
            {counts[status]} {progressStatuses[status].label.toLowerCase()}
          </Chip>
        ))}
      </div>}
    </div>
  );
}

type StepActions = {
  onToggle: (id: string) => void;
  onTemplate: (file: string) => void;
  onEditStep: (id: string) => void;
  onEditProgress: (id: string) => void;
};

function StepCard({ step, open, tracking, saved, documents, onToggle, onTemplate, onEditStep, onEditProgress }: StepActions & {
  step: FrameworkStep; open: boolean; tracking: boolean; saved?: ProcessProgress;
  documents: Map<string, ProcessDocument>;
}) {
  const { label, tone } = progressStatuses[saved?.status ?? "not_started"];
  const files = step.docs.map((name) => documents.get(name)).filter((file): file is ProcessDocument => !!file);
  return (
    <li className="min-w-0">
      <Card as="div" className="overflow-hidden rounded-xl p-0 shadow-none">
        <div className="flex flex-wrap items-start gap-2 px-3 py-3 sm:flex-nowrap sm:px-4">
          <button type="button" id={`qa-step-${step.id}`} aria-expanded={open} aria-controls={`qa-detail-${step.id}`}
            onClick={() => onToggle(step.id)}
            className="flex min-w-0 flex-1 scroll-mt-20 items-start gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Chip tone="accent" className="shrink-0 tabular-nums">{step.id}</Chip>
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block font-semibold text-foreground">{step.phase}</span>
              <span className={cn("block text-sm leading-5 text-muted-foreground", !open && "line-clamp-1")}>{step.action}</span>
            </span>
            <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} aria-hidden="true" />
          </button>
          {tracking && <StatusBadge value={label} tone={tone} className="ml-auto" />}
        </div>
        <div id={`qa-detail-${step.id}`} hidden={!open} className="space-y-4 border-t bg-muted/20 p-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Owners</p>
              <div className="flex flex-wrap gap-1.5">{[...new Set(ownerNames(step.owner))].map((owner) => <Chip key={owner}>{owner}</Chip>)}</div>
            </div>
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><FileCheck2 className="size-4" /> Deliverable</p>
              <p className="text-sm font-medium">{step.deliverable}</p>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Templates and folder paths</p>
            {files.length ? (
              <ul className="grid gap-2 lg:grid-cols-2">
                {files.map((file) => <li key={file.file} className="min-w-0 rounded-lg border bg-card p-2.5">
                  <TemplateChip doc={file} onOpen={onTemplate} />
                  <p className="mt-1 break-words px-2 text-xs text-muted-foreground">{file.folder_path}</p>
                </li>)}
              </ul>
            ) : <p className="text-sm text-muted-foreground">This step has no linked templates.</p>}
          </div>
          {step.note && <p className="whitespace-pre-wrap rounded-lg border p-3 text-sm leading-6">{step.note}</p>}
          {tracking && saved && (saved.note || saved.owner_person || saved.delivery_link) && (
            <div className="space-y-1 rounded-lg border bg-card p-3 text-sm">
              {saved.owner_person && <p className="font-medium">Assigned to {saved.owner_person}</p>}
              {saved.note && <p className="whitespace-pre-wrap break-words">{saved.note}</p>}
              {saved.delivery_link && <ExternalText href={saved.delivery_link}>Open delivery evidence</ExternalText>}
              <p className="text-xs text-muted-foreground">Updated {formatDate(saved.updated_at, "time")}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {tracking && <Button variant="default" size="sm" onClick={() => onEditProgress(step.id)}>
              <SlidersHorizontal aria-hidden="true" /> Update progress
            </Button>}
            <Button variant="outline" size="sm" onClick={() => onEditStep(step.id)}>
              <Pencil aria-hidden="true" /> Edit step
            </Button>
          </div>
        </div>
      </Card>
    </li>
  );
}

export function Journey({ framework, projectName, progress, openSteps, onToggleAll, ...actions }: StepActions & {
  framework: ProcessFramework; projectName?: string; progress: ProgressMap;
  openSteps: Set<string>; onToggleAll: () => void;
}) {
  const stepMap = new Map(framework.steps.map((step) => [step.id, step]));
  const documents = new Map(framework.documents.map((doc) => [doc.file, doc]));
  const expanded = framework.steps.every(({ id }) => openSteps.has(id));

  return (
    <div className="space-y-6">
      {projectName && <Card className="space-y-3">
        <SectionHeader title={`${projectName} progress`} description="N/A steps are excluded from the completion percentage." icon={ClipboardCheck} />
        <ProgressSummary steps={framework.steps.map(({ id }) => id)} progress={progress} title="Overall project progress" />
      </Card>}
      <SectionHeader title="Milestone journey" description={`${framework.milestones.length} PM milestones · ${framework.steps.length} QA steps`}
        action={<Button variant="outline" size="sm" onClick={onToggleAll}>{expanded ? "Collapse all" : "Expand all"}</Button>} />
      {!framework.milestones.length && <EmptyState title="No milestones yet" message="Load the QA framework to see the project journey." />}
      <ol className="space-y-6">
        {framework.milestones.map((milestone) => (
          <li key={milestone.position} className="relative min-w-0 pl-8 before:absolute before:top-8 before:bottom-[-1.75rem] before:left-3 before:border-l before:border-border last:before:hidden sm:pl-12 sm:before:left-4">
            <span className="absolute top-4 left-0 grid size-6 place-items-center rounded-full border border-primary/30 bg-card text-xs font-semibold text-primary tabular-nums sm:size-8" aria-hidden="true">{milestone.position}</span>
            <Card className="space-y-4 p-3 sm:p-5">
              <div className="space-y-3">
                <h3 className="text-base font-semibold tracking-tight sm:text-lg">{milestone.name}</h3>
                <dl className="grid gap-3 text-sm lg:grid-cols-2">
                  <div><dt className="font-medium">What QA does</dt><dd className="mt-1 leading-5 text-muted-foreground">{milestone.qa}</dd></div>
                  <div><dt className="font-medium">What QA delivers</dt><dd className="mt-1 leading-5 text-muted-foreground">{milestone.delivery}</dd></div>
                </dl>
                {projectName && <ProgressSummary steps={milestone.steps} progress={progress} title={`${milestone.name} progress`} compact />}
              </div>
              <ol className="space-y-2" aria-label={`${milestone.name} steps`}>
                {milestone.steps.map((id) => {
                  const step = stepMap.get(id);
                  return step && <StepCard key={id} step={step} documents={documents}
                    open={openSteps.has(id)} tracking={!!projectName} saved={progress.get(id)} {...actions} />;
                })}
              </ol>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
