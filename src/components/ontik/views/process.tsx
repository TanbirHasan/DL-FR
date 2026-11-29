"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, Files, FolderTree, GitBranch, ListChecks, Route, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Workspace } from "@/lib/ontik";
import type { ProcessFramework } from "@/lib/qa-process";
import { Card, Chip, EmptyState, Page, PageHeader } from "../ds";
import { EntryEditor, SelectInput } from "../forms";
import { LegacyProcess } from "./legacy-process";
import { ProgressEditor, StepEditor } from "./qa-process/editors";
import { Journey } from "./qa-process/journey";
import { DriveMap, Lifecycle, Roles, Rules } from "./qa-process/reference";
import { DocumentCatalog, TemplatePanel } from "./qa-process/templates";

const purpose = "When a new project starts, we copy the Example Project Drive, then follow these steps from start to finish. Each step has a deliverable, and each deliverable is a template in a known folder, so nothing gets lost.";
const tabs = [
  { value: "journey", label: "Journey", icon: Route },
  { value: "documents", label: "Documents", icon: Files },
  { value: "drive", label: "Drive map", icon: FolderTree },
  { value: "flow", label: "Flow", icon: GitBranch },
  { value: "roles", label: "Roles", icon: Users },
  { value: "rules", label: "Rules", icon: ListChecks },
];

export function Process({ data }: { data: Workspace }) {
  if (data.process) return <FrameworkPage framework={data.process} data={data} />;
  return (
    <Page>
      <PageHeader title="QA process flow" subtitle={purpose}
        actions={<EntryEditor type="process_steps" data={data} buttonLabel="Add step" />} />
      <EmptyState icon={ClipboardCheck} title="The QA framework has not been loaded"
        message="Seed the framework to see the milestone journey, the template library and the Drive map." compact />
      {data.process_steps.length > 0 && <LegacyProcess data={data} />}
    </Page>
  );
}

function FrameworkPage({ framework, data }: { framework: ProcessFramework; data: Workspace }) {
  const [tab, setTab] = useState("journey");
  const [projectId, setProjectId] = useState("");
  const [openSteps, setOpenSteps] = useState(() => new Set<string>());
  const [jump, setJump] = useState<{ id: string }>();
  const [file, setFile] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string; type: "step" | "progress" }>();
  const focusFrom = useRef<HTMLElement | null>(null);
  const project = data.projects.find(({ id }) => id === projectId);
  const progress = new Map(framework.progress.filter((row) => row.project_id === project?.id).map((row) => [row.step_id, row]));
  const template = framework.documents.find((doc) => doc.file === file);
  const selectedStep = framework.steps.find(({ id }) => id === edit?.id);

  useEffect(() => {
    if (!jump || tab !== "journey") return;
    const frame = requestAnimationFrame(() => {
      const button = document.getElementById(`qa-step-${jump.id}`);
      button?.focus({ preventScroll: true });
      button?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [jump, tab]);

  function jumpToStep(id: string) {
    setFile(null);
    setOpenSteps((opened) => new Set(opened).add(id));
    setTab("journey");
    setJump({ id });
  }

  function rememberFocus() {
    focusFrom.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  function restoreFocus() {
    const trigger = focusFrom.current;
    focusFrom.current = null;
    requestAnimationFrame(() => trigger?.focus({ preventScroll: true }));
  }

  return (
    <Page>
      <PageHeader title="QA process flow" subtitle={purpose} meta={<Chip tone="accent">{framework.version}</Chip>} />
      <Card className="grid gap-3 p-4 sm:grid-cols-[minmax(14rem,20rem)_1fr] sm:items-end">
        <SelectInput label="Project" value={projectId} onChange={setProjectId} emptyLabel="No project selected"
          options={data.projects.map(({ id, name }) => ({ value: id, label: name }))} />
        <p className="pb-1 text-sm text-muted-foreground">
          {project ? `Tracking ${project.name} across the QA framework.` : "Select a project to track step status and attach delivery evidence."}
        </p>
      </Card>
      <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-5">
        <TabsList aria-label="QA process views" className="grid h-auto w-full grid-cols-3 gap-1 p-1 sm:grid-cols-6">
          {tabs.map(({ value, label, icon: Icon }) => <TabsTrigger key={value} value={value} className="h-9 min-w-0 gap-1.5 px-1 text-xs sm:text-sm">
            <Icon className="shrink-0" aria-hidden="true" /><span>{label}</span>
          </TabsTrigger>)}
        </TabsList>
        <TabsContent value="journey" className="space-y-5">
          <Journey framework={framework} projectName={project?.name} progress={progress} openSteps={openSteps}
            onToggle={(id) => setOpenSteps((opened) => {
              const next = new Set(opened);
              if (!next.delete(id)) next.add(id);
              return next;
            })}
            onToggleAll={() => setOpenSteps((opened) =>
              framework.steps.every(({ id }) => opened.has(id)) ? new Set() : new Set(framework.steps.map(({ id }) => id)))}
            onTemplate={(name) => { rememberFocus(); setFile(name); }}
            onEditStep={(id) => { rememberFocus(); setEdit({ id, type: "step" }); }}
            onEditProgress={(id) => { rememberFocus(); setEdit({ id, type: "progress" }); }} />
          {data.process_steps.length > 0 && (
            <details className="rounded-xl border bg-card p-4">
              <summary className="cursor-pointer rounded-sm text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring">Earlier process notes</summary>
              <div className="mt-4 space-y-4">
                <EntryEditor type="process_steps" data={data} buttonLabel="Add legacy step" />
                <LegacyProcess data={data} />
              </div>
            </details>
          )}
        </TabsContent>
        <TabsContent value="documents">
          <DocumentCatalog framework={framework} onOpen={(name) => { rememberFocus(); setFile(name); }} onJump={jumpToStep} />
        </TabsContent>
        <TabsContent value="drive"><DriveMap framework={framework} onOpen={(name) => { rememberFocus(); setFile(name); }} /></TabsContent>
        <TabsContent value="flow"><Lifecycle framework={framework} onJump={jumpToStep} /></TabsContent>
        <TabsContent value="roles"><Roles framework={framework} onJump={jumpToStep} /></TabsContent>
        <TabsContent value="rules"><Rules framework={framework} /></TabsContent>
      </Tabs>
      {template && <TemplatePanel key={template.file} doc={template}
        onClose={() => { setFile(null); restoreFocus(); }} onJump={jumpToStep} />}
      {selectedStep && edit?.type === "step" && <StepEditor step={selectedStep} phases={framework.phases}
        onClose={() => { setEdit(undefined); restoreFocus(); }} />}
      {selectedStep && project && edit?.type === "progress" && <ProgressEditor
        project={project} step={selectedStep} saved={progress.get(selectedStep.id)} people={data.people}
        onClose={() => { setEdit(undefined); restoreFocus(); }} />}
    </Page>
  );
}
