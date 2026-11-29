"use client";

import { ArrowDown, ArrowRight, ChevronDown, Flag, FolderOpen, GitBranch, Repeat2, ShieldCheck, Users } from "lucide-react";
import { indexDriveDocuments, ownerNames } from "@/lib/qa-process";
import type { DriveFolder, ProcessDocument, ProcessFramework } from "@/lib/qa-process";
import { Card, Chip, EmptyState, LinkChip, SectionHeader } from "../../ds";
import { StepLink, TemplateChip } from "./templates";

const folderTones = { Core: "accent", "In scope": "info", "As needed": "neutral" } as const;

function DriveBranch({ folder, branches, files, onOpen }: {
  folder: DriveFolder; branches: ReturnType<typeof makeDriveIndex>;
  files: Map<string, ProcessDocument[]>; onOpen: (file: string) => void;
}) {
  const folders = branches.get(folder.path) ?? [];
  const documents = files.get(folder.path) ?? [];
  return (
    <li className="min-w-0">
      <details open={folder.level === 0} className="rounded-xl border bg-card [&[open]>summary>svg:last-child]:rotate-180">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-xl p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <FolderOpen className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words font-medium">{folder.name}</span>
          <Chip tone={folderTones[folder.when]}>{folder.when}</Chip>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </summary>
        <div className="space-y-3 border-t p-3 sm:p-4">
          <p className="text-sm leading-5 text-muted-foreground">{folder.holds}</p>
          {documents.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2" aria-label={`${folder.name} templates`}>
              {documents.map((doc) => (
                <li key={doc.file} className="min-w-0 rounded-lg border p-2">
                  <TemplateChip doc={doc} onOpen={onOpen} />
                  <p className="break-words px-2 text-xs text-muted-foreground">{doc.folder_path}</p>
                </li>
              ))}
            </ul>
          )}
          {folders.length > 0 && <ul className="space-y-2 border-l pl-2 sm:pl-4">
            {folders.map((child) => <DriveBranch key={child.path} folder={child} branches={branches} files={files} onOpen={onOpen} />)}
          </ul>}
        </div>
      </details>
    </li>
  );
}

function makeDriveIndex(folders: DriveFolder[]) {
  const branches = new Map<string | null, DriveFolder[]>();
  for (const folder of folders) {
    const branch = branches.get(folder.parent_path) ?? [];
    branch.push(folder);
    branches.set(folder.parent_path, branch);
  }
  return branches;
}

export function DriveMap({ framework, onOpen }: { framework: ProcessFramework; onOpen: (file: string) => void }) {
  const tree = makeDriveIndex(framework.drive_tree);
  const roots = tree.get(null) ?? [];
  const files = indexDriveDocuments(framework.drive_tree, framework.documents);
  return (
    <div className="space-y-4">
      <SectionHeader title="Example Project Drive" description="Expand a folder to see what it holds and where each template belongs." icon={FolderOpen}
        action={<LinkChip url={framework.drive_example_folder} title="Open Example Project Drive" kind="drive" />} />
      {roots.length ? <ul aria-label="Project Drive folders" className="space-y-2">
        {roots.map((folder) => <DriveBranch key={folder.path} folder={folder} branches={tree} files={files} onOpen={onOpen} />)}
      </ul> : <EmptyState title="Drive map is empty" message="Load the folder tree from the QA framework." icon={FolderOpen} />}
    </div>
  );
}

export function Lifecycle({ framework, onJump }: { framework: ProcessFramework; onJump: (id: string) => void }) {
  const ids = new Set(framework.steps.map(({ id }) => id));
  const loop = framework.guide.sprint_loop.filter(({ step_id }) => ids.has(step_id));
  const gates = framework.guide.gates.filter(({ step_id }) => ids.has(step_id));
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <SectionHeader title="Project lifecycle" description="Follow the milestones in order. Each stage links to its first QA step." icon={GitBranch} />
        <ol className="flex flex-col gap-2 lg:flex-row">
          {framework.milestones.map((milestone, index) => (
            <li key={milestone.position} className="flex min-w-0 flex-1 flex-col items-stretch gap-2 lg:flex-row">
              <button type="button" onClick={() => onJump(milestone.steps[0])}
                className="flex min-h-20 min-w-0 flex-1 flex-col gap-2 rounded-lg border bg-muted/25 p-2.5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                <span className="text-xs font-semibold text-primary tabular-nums">{milestone.position}</span>
                <span className="break-words text-xs font-medium leading-5 lg:text-sm">{milestone.name}</span>
              </button>
              {index < framework.milestones.length - 1 && <>
                <ArrowRight className="hidden size-3 shrink-0 self-center text-muted-foreground lg:block" aria-hidden="true" />
                <ArrowDown className="size-3 self-center text-muted-foreground lg:hidden" aria-hidden="true" />
              </>}
            </li>
          ))}
        </ol>
      </Card>
      <div className="flex justify-center text-muted-foreground" aria-hidden="true"><ArrowDown className="size-5" /></div>
      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <Card className="space-y-4">
          <SectionHeader title="Sprint loop" description="Repeat the cycle for the next sprint until project handover." icon={Repeat2} />
          <ol className="flex flex-wrap items-center gap-2">
            {loop.map(({ label, step_id }, index) => <li key={step_id} className="inline-flex items-center gap-2 text-sm">
              <span className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2"><span>{label}</span><StepLink id={step_id} onJump={onJump} /></span>
              {index < loop.length - 1 && <ArrowRight className="size-3 text-muted-foreground" aria-hidden="true" />}
            </li>)}
          </ol>
        </Card>
        <Card className="space-y-4">
          <SectionHeader title="Release and sign-off" icon={Flag} />
          <ol className="space-y-2">
            {gates.map(({ label, step_id }) => <li key={step_id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 p-2.5 text-sm">
              <span>{label}</span><StepLink id={step_id} onJump={onJump} />
            </li>)}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export function Roles({ framework, onJump }: { framework: ProcessFramework; onJump: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <SectionHeader title="Roles and responsibilities" description="The step owners in the framework determine the QA references below." icon={Users} />
      <div className="grid gap-4 lg:grid-cols-2">
        {framework.guide.roles.map((role) => {
          const aliases = role.aliases.map((name) => name.toLowerCase());
          const steps = framework.steps.filter(({ owner }) => ownerNames(owner).some((name) => aliases.includes(name.toLowerCase())));
          return <Card key={role.name} className="space-y-4">
            <h3 className="text-base font-semibold">{role.name}</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-6">{role.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">{steps.length} QA steps</p>
              <div className="flex flex-wrap gap-1.5">{steps.map(({ id }) => <StepLink key={id} id={id} onJump={onJump} />)}</div>
            </div>
          </Card>;
        })}
      </div>
    </div>
  );
}

export function Rules({ framework }: { framework: ProcessFramework }) {
  return (
    <div className="space-y-4">
      <SectionHeader title="Working rules" icon={ShieldCheck} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {framework.guide.rules.map(({ title, body }) => <Card key={title} className="space-y-2">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm leading-6 text-muted-foreground">{body}</p>
        </Card>)}
      </div>
    </div>
  );
}
