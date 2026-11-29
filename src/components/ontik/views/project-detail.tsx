"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatDate, isOverdue, label, linkKind, linkKindLabel, list, relativeTime,
} from "@/lib/ontik";
import type {
  KeyFact, LinkKind, Project, ProjectQuestion, ProjectUser, Question, ScopeItem, StackRow, TimelineRow, Workspace,
} from "@/lib/ontik";
import { cn } from "@/lib/utils";
import { ontikApi, useOntikMutation } from "../data";
import {
  Avatar, BackLink, Card, Chip, Disclosure, EmptyState, Field, LinkChip, Meta, Page, PageHeader, Panel, StatusBadge,
  TimelineItem, type,
} from "../ds";
import { Drawer, EntryEditor, RowsEditor, SelectInput, TextArea, TextInput } from "../forms";

/* ----------------------------- Section editors --------------------------- */

type SectionKey = "overview" | "scope_in" | "scope_out" | "users" | "stack" | "timeline" | "questions";
type Errors = Record<string, string>;

function useSectionSave(project: Project, noun: string, onClose: () => void) {
  return useOntikMutation((body: Record<string, unknown>) => ontikApi.patchProject(project.id, body), {
    success: `${noun} saved`, silentError: true, onSuccess: onClose,
  });
}

const clean = (value: string) => value.trim();
const lines = (value: string) => value.split(/\r?\n/).map(clean).filter(Boolean);

function OverviewEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [tagline, setTagline] = useState(project.tagline ?? "");
  const [purpose, setPurpose] = useState(project.purpose ?? "");
  const [facts, setFacts] = useState<KeyFact[]>(() => list(project.key_facts_json).map((row) => ({ ...row })));
  const [risks, setRisks] = useState<{ text: string }[]>(() => list(project.risks_json).map((text) => ({ text })));
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "Overview", onClose);

  function submit() {
    const next: Errors = {};
    facts.forEach((row, index) => {
      if ((row.label.trim() || row.value.trim()) && !(row.label.trim() && row.value.trim())) {
        next[`fact${index}`] = "Add both a label and a value, or remove the row.";
      }
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({
      tagline: clean(tagline) || null,
      purpose: clean(purpose) || null,
      key_facts_json: facts.filter((row) => row.label.trim() && row.value.trim()).map((row) => ({ label: clean(row.label), value: clean(row.value) })),
      risks_json: risks.map((row) => clean(row.text)).filter(Boolean),
    });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit overview" description="Plain text only. Never add passwords or logins."
      onSubmit={submit} pending={save.isPending} error={save.error} width="sm:max-w-xl">
      <TextInput label="Tagline" value={tagline} onChange={setTagline} hint="One line that says what the project is." maxLength={300} />
      <TextArea label="What it is used for" value={purpose} onChange={setPurpose} rows={5} />
      <RowsEditor legend="Key fact" rows={facts} onChange={setFacts} blank={() => ({ label: "", value: "" })} addLabel="Add key fact"
        emptyText="For example QA hours, dev hours or uptime target.">
        {(row, update, index) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Label" value={row.label} onChange={(label) => update({ label })} error={errors[`fact${index}`]} />
            <TextInput label="Value" value={row.value} onChange={(value) => update({ value })} />
          </div>
        )}
      </RowsEditor>
      <RowsEditor legend="Risk" rows={risks} onChange={setRisks} blank={() => ({ text: "" })} addLabel="Add risk" emptyText="No risks recorded.">
        {(row, update) => <TextArea label="Risk" value={row.text} onChange={(text) => update({ text })} rows={2} />}
      </RowsEditor>
    </Drawer>
  );
}

type ModuleRow = { module: string; items: string };

function scopeRows(scope: ScopeItem[]): ModuleRow[] {
  const rows: ModuleRow[] = [];
  const general: string[] = [];
  for (const item of scope) {
    if (typeof item === "string") general.push(item);
    else rows.push({ module: item.module, items: item.items.join("\n") });
  }
  if (general.length) rows.unshift({ module: "General", items: general.join("\n") });
  return rows;
}

function ScopeInEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<ModuleRow[]>(() => scopeRows(list(project.scope_in_json)));
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "In scope", onClose);

  function submit() {
    const next: Errors = {};
    rows.forEach((row, index) => {
      if (!row.module.trim() && !row.items.trim()) return;
      if (!row.module.trim()) next[`module${index}`] = "Module name is required.";
      else if (!lines(row.items).length) next[`items${index}`] = "Add at least one item.";
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({
      scope_in_json: rows.filter((row) => row.module.trim() && lines(row.items).length)
        .map((row) => ({ module: clean(row.module), items: lines(row.items) })),
    });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit in scope" onSubmit={submit}
      pending={save.isPending} error={save.error} width="sm:max-w-xl">
      <RowsEditor legend="Module" rows={rows} onChange={setRows} blank={() => ({ module: "", items: "" })} addLabel="Add module"
        emptyText="Group the features that are in scope by module.">
        {(row, update, index) => (
          <>
            <TextInput label="Module" value={row.module} onChange={(module) => update({ module })} error={errors[`module${index}`]} />
            <TextArea label="Items, one per line" value={row.items} onChange={(items) => update({ items })} rows={4} error={errors[`items${index}`]} />
          </>
        )}
      </RowsEditor>
    </Drawer>
  );
}

function ScopeOutEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<{ text: string }[]>(() => list(project.scope_out_json).map((text) => ({ text })));
  const save = useSectionSave(project, "Out of scope", onClose);
  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit out of scope" pending={save.isPending} error={save.error}
      onSubmit={() => save.mutate({ scope_out_json: rows.map((row) => clean(row.text)).filter(Boolean) })}>
      <RowsEditor legend="Item" rows={rows} onChange={setRows} blank={() => ({ text: "" })} addLabel="Add item" emptyText="Nothing is excluded yet.">
        {(row, update) => <TextInput label="Out of scope" value={row.text} onChange={(text) => update({ text })} />}
      </RowsEditor>
    </Drawer>
  );
}

function UsersEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<{ name: string; description: string; platform: string }[]>(
    () => list(project.users_json).map((user) => ({ name: user.name, description: user.description ?? "", platform: user.platform ?? "" })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "Users", onClose);

  function submit() {
    const next: Errors = {};
    rows.forEach((row, index) => {
      if ((row.description.trim() || row.platform.trim()) && !row.name.trim()) next[`name${index}`] = "Name is required.";
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({
      users_json: rows.filter((row) => row.name.trim()).map((row) => ({
        name: clean(row.name), description: clean(row.description) || null, platform: clean(row.platform) || null,
      })),
    });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit users" description="The roles that use the product."
      onSubmit={submit} pending={save.isPending} error={save.error}>
      <RowsEditor legend="User" rows={rows} onChange={setRows} blank={() => ({ name: "", description: "", platform: "" })} addLabel="Add user"
        emptyText="Add the actors, such as Merchant or Admin.">
        {(row, update, index) => (
          <>
            <TextInput label="Name" value={row.name} onChange={(name) => update({ name })} error={errors[`name${index}`]} />
            <TextArea label="Description" value={row.description} onChange={(description) => update({ description })} rows={2} />
            <TextInput label="Platform" value={row.platform} onChange={(platform) => update({ platform })} placeholder="Web, Android, iOS…" />
          </>
        )}
      </RowsEditor>
    </Drawer>
  );
}

function StackEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<StackRow[]>(() => list(project.tech_stack_json).map((row) => ({ ...row })));
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "Tech stack", onClose);

  function submit() {
    const next: Errors = {};
    rows.forEach((row, index) => {
      if (!(row.area.trim() && row.tools.trim()) && (row.area.trim() || row.tools.trim())) next[`row${index}`] = "Add both an area and its tools, or remove the row.";
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({ tech_stack_json: rows.filter((row) => row.area.trim() && row.tools.trim()).map((row) => ({ area: clean(row.area), tools: clean(row.tools) })) });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit tech stack" onSubmit={submit} pending={save.isPending} error={save.error}>
      <RowsEditor legend="Stack row" rows={rows} onChange={setRows} blank={() => ({ area: "", tools: "" })} addLabel="Add row" emptyText="For example Frontend: Next.js.">
        {(row, update, index) => (
          <>
            <TextInput label="Area" value={row.area} onChange={(area) => update({ area })} error={errors[`row${index}`]} />
            <TextInput label="Tools" value={row.tools} onChange={(tools) => update({ tools })} />
          </>
        )}
      </RowsEditor>
    </Drawer>
  );
}

function TimelineEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<{ label: string; detail: string }[]>(
    () => list(project.timeline_json).map((row) => ({ label: row.label, detail: row.detail ?? "" })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "Timeline", onClose);

  function submit() {
    const next: Errors = {};
    rows.forEach((row, index) => { if (row.detail.trim() && !row.label.trim()) next[`label${index}`] = "Label is required."; });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({ timeline_json: rows.filter((row) => row.label.trim()).map((row) => ({ label: clean(row.label), detail: clean(row.detail) || null })) });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit timeline" description="Entries show in the order you list them."
      onSubmit={submit} pending={save.isPending} error={save.error}>
      <RowsEditor legend="Milestone" rows={rows} onChange={setRows} blank={() => ({ label: "", detail: "" })} addLabel="Add milestone" emptyText="No milestones yet.">
        {(row, update, index) => (
          <>
            <TextInput label="Label" value={row.label} onChange={(label) => update({ label })} error={errors[`label${index}`]} placeholder="Kick-off, UAT, Launch…" />
            <TextArea label="Detail" value={row.detail} onChange={(detail) => update({ detail })} rows={2} />
          </>
        )}
      </RowsEditor>
    </Drawer>
  );
}

function QuestionsEditor({ project, onClose }: { project: Project; onClose: () => void }) {
  const [rows, setRows] = useState<{ question: string; owner: string; status: string }[]>(
    () => list(project.open_questions_json).map((row) => ({ question: row.question, owner: row.owner ?? "", status: row.status })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const save = useSectionSave(project, "Open questions", onClose);

  function submit() {
    const next: Errors = {};
    rows.forEach((row, index) => { if (!row.question.trim() && row.owner.trim()) next[`q${index}`] = "Question is required."; });
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({
      open_questions_json: rows.filter((row) => row.question.trim()).map((row) => ({
        question: clean(row.question), owner: clean(row.owner) || null, status: row.status === "answered" ? "answered" : "open",
      })),
    });
  }

  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit project questions" onSubmit={submit}
      pending={save.isPending} error={save.error} width="sm:max-w-xl">
      <RowsEditor legend="Question" rows={rows} onChange={setRows} blank={() => ({ question: "", owner: "", status: "open" })} addLabel="Add question"
        emptyText="Questions that need an answer before the work can move on.">
        {(row, update, index) => (
          <>
            <TextArea label="Question" value={row.question} onChange={(question) => update({ question })} rows={2} error={errors[`q${index}`]} />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextInput label="Owner" value={row.owner} onChange={(owner) => update({ owner })} />
              <SelectInput label="Status" value={row.status} onChange={(status) => update({ status })} options={["open", "answered"]} emptyLabel="Open" />
            </div>
          </>
        )}
      </RowsEditor>
    </Drawer>
  );
}

function SectionEditor({ section, project, onClose }: { section: SectionKey; project: Project; onClose: () => void }) {
  switch (section) {
    case "overview": return <OverviewEditor project={project} onClose={onClose} />;
    case "scope_in": return <ScopeInEditor project={project} onClose={onClose} />;
    case "scope_out": return <ScopeOutEditor project={project} onClose={onClose} />;
    case "users": return <UsersEditor project={project} onClose={onClose} />;
    case "stack": return <StackEditor project={project} onClose={onClose} />;
    case "timeline": return <TimelineEditor project={project} onClose={onClose} />;
    case "questions": return <QuestionsEditor project={project} onClose={onClose} />;
  }
}

/** Edit / Add button plus the drawer, mounted only while open so its state always starts from the project. */
function EditSection({ section, project, empty, name }: { section: SectionKey; project: Project; empty?: boolean; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant={empty ? "outline" : "ghost"} size="sm" onClick={() => setOpen(true)}
        aria-label={`${empty ? "Add" : "Edit"} ${name}`}>
        {empty ? <Plus /> : <Pencil />}{empty ? `Add ${name}` : "Edit"}
      </Button>
      {open && <SectionEditor section={section} project={project} onClose={() => setOpen(false)} />}
    </>
  );
}

function SectionEmpty({ title, message, section, project, name }: {
  title: string; message: string; section: SectionKey; project: Project; name: string;
}) {
  return <EmptyState title={title} message={message} action={<EditSection section={section} project={project} name={name} empty />} />;
}

/* ----------------------------- Tabs content ------------------------------ */

function OverviewTab({ project }: { project: Project }) {
  const facts = list(project.key_facts_json);
  const risks = list(project.risks_json);
  const hasOverview = project.tagline || project.purpose || facts.length || risks.length;
  if (!hasOverview) {
    return <SectionEmpty title="No overview yet" message="Add a tagline, what the project is used for, key facts and risks." section="overview" project={project} name="overview" />;
  }
  return (
    <div className="grid gap-4">
      <Panel title="About" action={<EditSection section="overview" project={project} name="overview" />}>
        <dl className="grid gap-4">
          <Field label="Tagline" value={project.tagline} />
          <Field label="What it is used for" value={project.purpose} />
          {!project.tagline && !project.purpose && <p className="text-sm text-muted-foreground">No description yet. Use Edit to add one.</p>}
        </dl>
      </Panel>
      <Panel title="Key facts" description="Numbers worth remembering.">
        {facts.length ? (
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {facts.map((fact, index) => (
              <div key={index} className="min-w-0 rounded-lg border bg-muted/20 p-3">
                <dt className={type.label}>{fact.label}</dt>
                <dd className={cn("mt-1 break-words text-xl font-semibold", type.num)}>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="text-sm text-muted-foreground">No key facts yet. Use Edit on About to add some.</p>}
      </Panel>
      <Panel title="Risks">
        {risks.length ? (
          <ul className="space-y-2">
            {risks.map((risk, index) => (
              <li key={index} className="flex gap-2 text-sm leading-6">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--ont-warning-fg)]" aria-hidden="true" />{risk}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No risks recorded.</p>}
      </Panel>
    </div>
  );
}

function ScopeTab({ project }: { project: Project }) {
  const scopeIn = list(project.scope_in_json);
  const scopeOut = list(project.scope_out_json);
  const plain = scopeIn.filter((item): item is string => typeof item === "string");
  const modules = scopeIn.filter((item): item is Exclude<ScopeItem, string> => typeof item !== "string");
  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Panel title="In scope" className="lg:col-span-2" action={scopeIn.length ? <EditSection section="scope_in" project={project} name="in scope" /> : undefined}>
        {scopeIn.length === 0 ? (
          <SectionEmpty title="Nothing in scope yet" message="List the modules and features this project covers." section="scope_in" project={project} name="in scope" />
        ) : (
          <div className="space-y-2">
            {plain.length > 0 && (
              <ul className="space-y-1.5 pb-2">
                {plain.map((item, index) => <li key={index} className="flex gap-2 text-sm"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--ont-accent-fg)]" aria-hidden="true" />{item}</li>)}
              </ul>
            )}
            {modules.map((module, index) => (
              <Disclosure key={index} title={module.module} summary={<span className={type.num}>{module.items.length} items</span>} defaultOpen={index === 0 && plain.length === 0}>
                <ul className="space-y-1.5">
                  {module.items.map((item, at) => <li key={at} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground" aria-hidden="true" />{item}</li>)}
                </ul>
              </Disclosure>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Out of scope" action={scopeOut.length ? <EditSection section="scope_out" project={project} name="out of scope" /> : undefined}>
        {scopeOut.length === 0 ? (
          <SectionEmpty title="Nothing excluded" message="Note what is deliberately not part of this project." section="scope_out" project={project} name="out of scope" />
        ) : (
          <ul className="space-y-1.5">
            {scopeOut.map((item, index) => <li key={index} className="flex gap-2 text-sm"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--ont-danger-fg)]" aria-hidden="true" />{item}</li>)}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function UsersTab({ project }: { project: Project }) {
  const users: ProjectUser[] = list(project.users_json);
  if (!users.length) return <SectionEmpty title="No users yet" message="Add the roles that use the product, such as Merchant, Rider or Admin." section="users" project={project} name="users" />;
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><EditSection section="users" project={project} name="users" /></div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {users.map((user, index) => (
          <Card as="li" key={index} className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} />
              <h3 className="min-w-0 truncate text-sm font-semibold">{user.name}</h3>
            </div>
            {user.description && <p className="text-sm leading-6 text-muted-foreground">{user.description}</p>}
            {user.platform && <Chip tone="info">{user.platform}</Chip>}
          </Card>
        ))}
      </ul>
    </div>
  );
}

function TechTimelineTab({ project }: { project: Project }) {
  const stack: StackRow[] = list(project.tech_stack_json);
  const timeline: TimelineRow[] = list(project.timeline_json);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Tech stack" action={stack.length ? <EditSection section="stack" project={project} name="tech stack" /> : undefined}>
        {stack.length === 0 ? (
          <SectionEmpty title="No tech stack yet" message="Record the tools used in each area." section="stack" project={project} name="tech stack" />
        ) : (
          <Table>
            <TableHeader><TableRow><TableHead>Area</TableHead><TableHead>Tools</TableHead></TableRow></TableHeader>
            <TableBody>
              {stack.map((row, index) => (
                <TableRow key={index}><TableCell className="font-medium">{row.area}</TableCell><TableCell className="whitespace-normal">{row.tools}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      <Panel title="Timeline" action={timeline.length ? <EditSection section="timeline" project={project} name="timeline" /> : undefined}>
        {timeline.length === 0 ? (
          <SectionEmpty title="No milestones yet" message="Add kick-off, review and launch dates as you learn them." section="timeline" project={project} name="timeline" />
        ) : (
          <ol>
            {timeline.map((row, index) => (
              <TimelineItem key={index} title={row.label} tone="accent" last={index === timeline.length - 1}>
                {row.detail && <p className="text-muted-foreground">{row.detail}</p>}
              </TimelineItem>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}

const lanes = [["open", "Open"], ["doing", "Doing"], ["done", "Done"]] as const;

function WorkTab({ project, data }: { project: Project; data: Workspace }) {
  const tasks = data.tasks.filter((task) => task.project_id === project.id);
  const tickets = data.jira_tickets.filter((ticket) => ticket.project_id === project.id);
  const move = useOntikMutation(({ id, status }: { id: string; status: string }) => ontikApi.patchTask(id, { status }), { success: "Task updated" });
  const personName = (id: string) => data.people.find((person) => person.id === id)?.name ?? "Unknown";
  return (
    <div className="space-y-4">
      <Panel title="Tasks" action={<EntryEditor type="tasks" data={data} defaults={{ project: project.name }} />}>
        {tasks.length === 0 ? (
          <EmptyState compact title="No tasks for this project" message="Tasks assigned to people on this project will show up here." />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {lanes.map(([status, title]) => {
              const items = tasks.filter((task) => task.status === status);
              return (
                <section key={status} aria-label={title} className="min-w-0 space-y-2 rounded-lg bg-muted/30 p-2">
                  <h3 className="flex items-center justify-between px-1 text-sm font-semibold">
                    {title}<span className={cn(type.caption, type.num)}>{items.length}</span>
                  </h3>
                  {items.length === 0 && <p className="px-1 py-2 text-xs text-muted-foreground">Nothing here.</p>}
                  {items.map((task) => (
                    <div key={task.id} className="space-y-2 rounded-lg border bg-card p-3">
                      <p className="break-words text-sm font-medium leading-5">{task.title}</p>
                      <Meta items={[personName(task.person_id), task.due_date && (
                        <span key="due" className={cn(isOverdue(task) && "font-medium text-[var(--ont-danger-fg)]")}>Due {formatDate(task.due_date)}</span>
                      )]} />
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        Move to
                        <select
                          aria-label={`Change status of ${task.title}`}
                          value={task.status}
                          disabled={move.isPending}
                          onChange={(event) => move.mutate({ id: task.id, status: event.target.value })}
                          className="h-7 rounded-md border border-input bg-background px-1.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {lanes.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                        </select>
                      </label>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        )}
      </Panel>
      <Panel title="Jira tickets" action={<EntryEditor type="jira_tickets" data={data} defaults={{ project: project.name }} />}>
        {tickets.length === 0 ? (
          <EmptyState compact title="No Jira tickets yet" message="Tickets linked to this project appear here after the next ingest." />
        ) : (
          <ul className="divide-y">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <LinkChip url={ticket.url} title={`${ticket.key} · ${ticket.title}`} kind="jira" />
                <span className="flex items-center gap-2">
                  {ticket.assignee && <span className={type.caption}>{ticket.assignee}</span>}
                  <Chip>{ticket.status}</Chip>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function DocumentsTab({ project, data }: { project: Project; data: Workspace }) {
  const docs = data.documents.filter((doc) => doc.project_id === project.id);
  const groups = new Map<LinkKind, typeof docs>();
  for (const doc of docs) {
    const kind = linkKind(doc.url);
    groups.set(kind, [...(groups.get(kind) ?? []), doc]);
  }
  const add = <EntryEditor type="documents" data={data} defaults={{ project: project.name }} />;
  return (
    <Panel title="Documents and links" description="Addresses only. Logins are never shown." action={add}>
      {docs.length === 0 ? (
        <EmptyState compact title="No documents yet" message="Links people share about this project are collected here." />
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([kind, items]) => (
            <section key={kind} aria-label={linkKindLabel[kind]} className="space-y-2">
              <h3 className="text-sm font-semibold">{linkKindLabel[kind]} <span className={cn(type.caption, type.num)}>({items.length})</span></h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((doc) => (
                  <li key={doc.id} className="min-w-0 space-y-1">
                    <LinkChip url={doc.url} title={doc.title} kind={kind} className="w-full" />
                    <p className={cn(type.caption, "px-1")}>
                      Shared by {data.people.find((person) => person.id === doc.shared_by)?.name ?? "someone"} · {formatDate(doc.date)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Panel>
  );
}

function QuestionAnswer({ question, onClose }: { question: Question; onClose: () => void }) {
  const [answer, setAnswer] = useState(question.answer ?? "");
  const [error, setError] = useState("");
  const save = useOntikMutation((body: Record<string, unknown>) => ontikApi.patchQuestion(question.id, body), {
    success: "Answer saved", silentError: true, onSuccess: onClose,
  });
  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Answer question" submitLabel="Save answer" pending={save.isPending} error={save.error}
      onSubmit={() => {
        if (!answer.trim()) { setError("Write the answer first."); return; }
        save.mutate({ answer: answer.trim(), status: "answered" });
      }}>
      <p className="rounded-lg bg-muted/40 p-3 text-sm">{question.question}</p>
      <TextArea label="Answer" value={answer} onChange={setAnswer} rows={5} required error={error} />
    </Drawer>
  );
}

function QuestionRow({ question, data }: { question: Question; data: Workspace }) {
  const [open, setOpen] = useState(false);
  const reopen = useOntikMutation(() => ontikApi.patchQuestion(question.id, { status: "open" }), { success: "Question reopened" });
  const person = data.people.find((entry) => entry.id === question.person_id)?.name;
  const answered = question.status === "answered";
  return (
    <li className="space-y-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 text-sm leading-6">{question.question}</p>
        <StatusBadge value={question.status} />
      </div>
      {person && <p className={type.caption}>Ask {person}</p>}
      {question.answer && <p className="rounded-md bg-muted/40 p-2 text-sm">{question.answer}</p>}
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>{answered ? "Edit answer" : "Answer"}</Button>
        {answered && <Button type="button" size="sm" variant="ghost" disabled={reopen.isPending} onClick={() => reopen.mutate(undefined)}>Reopen</Button>}
      </div>
      {open && <QuestionAnswer question={question} onClose={() => setOpen(false)} />}
    </li>
  );
}

function ConversationsTab({ project, data }: { project: Project; data: Workspace }) {
  const conversations = data.conversations.filter((entry) => entry.project_id === project.id);
  const questions = data.questions.filter((entry) => entry.project_id === project.id);
  const rows: ProjectQuestion[] = list(project.open_questions_json);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Conversations" action={<EntryEditor type="conversations" data={data} defaults={{ project: project.name }} />}>
        {conversations.length === 0 ? (
          <EmptyState compact title="No conversations yet" message="Chats and meetings about this project will be logged here." />
        ) : (
          <ol>
            {conversations.map((entry, index) => (
              <TimelineItem key={entry.id} last={index === conversations.length - 1} tone="info"
                title={data.people.find((person) => person.id === entry.person_id)?.name ?? "Conversation"}
                meta={<Meta items={[label(entry.channel), relativeTime(entry.date), formatDate(entry.date, "time")]} />}>
                <p className="whitespace-pre-wrap">{entry.summary}</p>
                {entry.next_step && <p className="text-muted-foreground"><span className="font-medium text-foreground">Next: </span>{entry.next_step}</p>}
                {entry.open_question && <p className="text-[var(--ont-warning-fg)]"><span className="font-medium">Open question: </span>{entry.open_question}</p>}
              </TimelineItem>
            ))}
          </ol>
        )}
      </Panel>
      <div className="space-y-4">
        <Panel title="Project questions" description="Kept on the project itself."
          action={rows.length ? <EditSection section="questions" project={project} name="project questions" /> : undefined}>
          {rows.length === 0 ? (
            <SectionEmpty title="No project questions" message="Record what is still unclear, who owns it and its status." section="questions" project={project} name="question" />
          ) : (
            <ul className="space-y-2">
              {rows.map((row, index) => (
                <li key={index} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm leading-6">{row.question}</p>
                    <p className={type.caption}>{row.owner ? `Owner: ${row.owner}` : "No owner"}</p>
                  </div>
                  <StatusBadge value={row.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Questions to ask" action={<EntryEditor type="questions" data={data} defaults={{ project: project.name }} />}>
          {questions.length === 0 ? (
            <EmptyState compact title="Nothing to ask" message="Add a question for someone on this project and mark it answered later." />
          ) : (
            <ul className="space-y-2">{questions.map((question) => <QuestionRow key={question.id} question={question} data={data} />)}</ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ----------------------------- Page -------------------------------------- */

const tabTriggerClass = "shrink-0";

export function ProjectDetail({ data, id }: { data: Workspace; id?: string }) {
  const project = data.projects.find((entry) => entry.id === id);
  if (!project) {
    return (
      <Page>
        <BackLink to="/ontik/projects">Projects</BackLink>
        <EmptyState title="Project not found" message="It may have been removed. Go back to the project list to pick another." />
      </Page>
    );
  }

  const stage = project.stage ?? project.status;
  const docs = data.documents.filter((doc) => doc.project_id === project.id);
  const quickLinks = docs.slice(0, 3);
  const counts = {
    tasks: data.tasks.filter((task) => task.project_id === project.id).length,
    docs: docs.length,
  };

  const meta: ReactNode = (
    <>
      {project.pm_name && <span className="flex items-center gap-2"><Avatar name={project.pm_name} size="sm" /><span>{project.pm_name}<span className="sr-only"> (project manager)</span></span></span>}
      {project.jira_key && <span><span className={type.label}>Jira </span><span className="font-medium">{project.jira_key}</span></span>}
      {project.qa_hours != null && <span><span className={type.label}>QA hours </span><span className={cn("font-medium", type.num)}>{project.qa_hours}</span></span>}
      {project.client_name && <span><span className={type.label}>Client </span><span className="font-medium">{project.client_name}</span></span>}
      <span className={type.caption}>Updated {relativeTime(project.updated_at)}</span>
    </>
  );

  return (
    <Page>
      <PageHeader
        back={{ to: "/ontik/projects", label: "Projects" }}
        title={project.name}
        subtitle={project.tagline}
        actions={(
          <>
            {stage && <StatusBadge value={stage} />}
            {project.priority && <StatusBadge value={project.priority} kind="priority" />}
            <EntryEditor type="projects" entry={project} data={data} variant="outline" buttonLabel="Edit details" />
          </>
        )}
        meta={meta}
      />

      {quickLinks.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Quick links">
          {quickLinks.map((doc) => <LinkChip key={doc.id} url={doc.url} title={doc.title} className="max-w-xs" />)}
        </div>
      )}

      <Tabs defaultValue="overview" className="min-w-0 gap-4">
        <div className="-mx-1 max-w-full overflow-x-auto px-1">
          <TabsList variant="line" className="flex-nowrap justify-start">
            <TabsTrigger className={tabTriggerClass} value="overview">Overview</TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="scope">Scope</TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="users">Users</TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="tech">Tech &amp; Timeline</TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="work">Work <span className={cn("ml-1", type.caption, type.num)}>{counts.tasks}</span></TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="docs">Documents &amp; Links <span className={cn("ml-1", type.caption, type.num)}>{counts.docs}</span></TabsTrigger>
            <TabsTrigger className={tabTriggerClass} value="talk">Conversations &amp; Questions</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="overview"><OverviewTab project={project} /></TabsContent>
        <TabsContent value="scope"><ScopeTab project={project} /></TabsContent>
        <TabsContent value="users"><UsersTab project={project} /></TabsContent>
        <TabsContent value="tech"><TechTimelineTab project={project} /></TabsContent>
        <TabsContent value="work"><WorkTab project={project} data={data} /></TabsContent>
        <TabsContent value="docs"><DocumentsTab project={project} data={data} /></TabsContent>
        <TabsContent value="talk"><ConversationsTab project={project} data={data} /></TabsContent>
      </Tabs>

      {project.summary && (
        <Card>
          <Disclosure title="Legacy notes" summary="Original free-text summary">
            <p className="whitespace-pre-wrap leading-6">{project.summary}</p>
          </Disclosure>
        </Card>
      )}
    </Page>
  );
}

