"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { apiClient, extractErrorMessage } from "@/lib/api/client";
import { formatDate, label, ontikTimeZone, processRoles, skillStatuses, taskStatuses } from "@/lib/ontik";
import type { Entries, Person, Project, Workspace } from "@/lib/ontik";
import { EntryEditor, selectClass, TrainingIdeas } from "./editor";

type View = "today" | "people" | "person" | "nourin" | "projects" | "project" | "process" | "timeline";
const titles: Record<View, string> = {
  today: "Today", people: "People", person: "Person", nourin: "Nourin",
  projects: "Projects", project: "Project", process: "QA Process Flow", timeline: "Timeline",
};

export function OntikScreen({ view, id }: { view: View; id?: string }) {
  const { user, isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: ["ontik", user?.id],
    queryFn: async ({ signal }) => (await apiClient.get<Workspace>("/ontik/workspace", { signal })).data,
    enabled: isAuthenticated,
    gcTime: 0,
    retry: false,
  });
  const data = query.data;
  if (query.isError) return (
    <div className="space-y-3">
      <Heading title={titles[view]} />
      <p role="alert" className="text-sm text-destructive">{extractErrorMessage(query.error, "Could not load Ontik.")}</p>
      <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
    </div>
  );
  if (!data) return <p role="status" className="text-sm text-muted-foreground">Loading Ontik…</p>;
  switch (view) {
    case "today": return <Today data={data} />;
    case "people": return <People data={data} />;
    case "person": return <PersonDetail data={data} id={id} />;
    case "nourin": return <Nourin data={data} />;
    case "projects": return <Projects data={data} />;
    case "project": return <ProjectDetail data={data} id={id} />;
    case "process": return <Process data={data} />;
    case "timeline": return <Timeline data={data} />;
  }
}

function Heading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {action}
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="break-words">{title}</CardTitle>{action}
      </CardHeader>
      <CardContent className="space-y-3 break-words">{children}</CardContent>
    </Card>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function LinkOut({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">
    {children} <ExternalLink className="inline size-3" aria-hidden="true" />
  </a>;
}

function FieldText({ name, value }: { name: string; value?: ReactNode }) {
  if (value == null || value === "") return null;
  return <p className="whitespace-pre-wrap text-sm"><span className="font-medium">{name} </span>{value}</p>;
}

function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-3 text-sm [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_h1]:text-lg [&_h2]:text-base [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_pre]:overflow-auto [&_ul]:list-disc">
      <ReactMarkdown skipHtml disallowedElements={["img"]}
        components={{ a: ({ href, children: content }) => href ? <LinkOut href={href}>{content}</LinkOut> : <>{content}</> }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

type ActivityType = "conversations" | "documents" | "tasks" | "skills" | "jira_tickets" | "digests" | "projects";
type Activity = { [K in ActivityType]: { type: K; entry: Entries[K] } }[ActivityType];

function ActivityRow({ item, data, showBrief = false }: { item: Activity; data: Workspace; showBrief?: boolean }) {
  const { type, entry } = item;
  const project = "project_id" in entry ? data.projects.find(({ id }) => id === entry.project_id)?.name : undefined;
  const personId = "person_id" in entry ? entry.person_id : "shared_by" in entry ? entry.shared_by : undefined;
  const person = data.people.find(({ id }) => id === personId)?.name;
  let title: ReactNode;
  let date: string;
  let detail: ReactNode;
  let status: string | undefined;

  switch (type) {
    case "conversations":
      title = person ? `Conversation with ${person}` : "Conversation";
      date = formatDate(entry.date, "time");
      status = label(entry.channel);
      detail = (
        <>
          <p className="whitespace-pre-wrap text-sm">{entry.summary}</p>
          <FieldText name="My instruction" value={entry.instruction} />
          <FieldText name="Next step" value={entry.next_step} />
          <FieldText name="Open question" value={entry.open_question} />
          {!entry.source_ref.startsWith("manual:") && (
            <FieldText name="Source" value={/^https?:\/\//i.test(entry.source_ref)
              ? <LinkOut href={entry.source_ref}>Open source</LinkOut> : entry.source_ref} />
          )}
        </>
      );
      break;
    case "documents":
      title = <LinkOut href={entry.url}>{entry.title}</LinkOut>;
      date = formatDate(entry.date, "time");
      detail = <FieldText name="Note" value={entry.note} />;
      break;
    case "tasks":
      title = entry.title;
      date = formatDate(entry.assigned_date);
      status = label(entry.status);
      detail = <>
        {entry.due_date && <FieldText name="Due" value={formatDate(entry.due_date)} />}
        <FieldText name="Note" value={entry.note} />
      </>;
      break;
    case "skills":
      title = entry.skill;
      date = formatDate(entry.date);
      status = label(entry.status);
      detail = <FieldText name="Note" value={entry.note} />;
      break;
    case "jira_tickets":
      title = <LinkOut href={entry.url}>{entry.key} · {entry.title}</LinkOut>;
      date = formatDate(entry.updated_at, "time");
      status = entry.status;
      detail = <FieldText name="Assignee" value={entry.assignee} />;
      break;
    case "digests":
      title = `${label(entry.kind)} brief`;
      date = formatDate(entry.date);
      detail = showBrief ? <Markdown>{entry.body_markdown}</Markdown> : (
        <details><summary className="cursor-pointer text-sm">Read brief</summary>
          <div className="mt-2"><Markdown>{entry.body_markdown}</Markdown></div>
        </details>
      );
      break;
    case "projects":
      title = <Link href={`/ontik/projects/${entry.id}`} className="text-primary underline underline-offset-4">{entry.name}</Link>;
      date = formatDate(entry.updated_at, "time");
      status = entry.status ?? undefined;
      detail = <FieldText name="Summary" value={entry.summary} />;
      break;
  }

  return (
    <li className="space-y-2 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{title}</p>
            {status && <Badge variant="secondary" className="max-w-full whitespace-normal">{status}</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            {[date, type !== "conversations" ? person : undefined, project].filter(Boolean).join(" · ")}
          </p>
        </div>
        <EntryEditor type={type} data={data} entry={entry} />
      </div>
      {detail}
    </li>
  );
}

function ActivityList({ data, type, entries, showBrief }: {
  data: Workspace; type: ActivityType; entries: Entries[ActivityType][]; showBrief?: boolean;
}) {
  if (!entries.length) return <Empty>No entries yet.</Empty>;
  return <ul>{entries.map((entry) => (
    <ActivityRow key={entry.id} data={data} item={{ type, entry } as Activity} showBrief={showBrief} />
  ))}</ul>;
}

function Collection<K extends ActivityType>({ title, data, type, entries, defaults }: {
  title: string; data: Workspace; type: K; entries: Entries[K][]; defaults?: Record<string, string>;
}) {
  return (
    <Panel title={title} action={<EntryEditor type={type} data={data} defaults={defaults} />}>
      <ActivityList data={data} type={type} entries={entries} />
    </Panel>
  );
}

function Today({ data }: { data: Workspace }) {
  const latest = data.digests[0];
  const openQuestions = data.conversations.filter(({ open_question }) => open_question);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const weekday = !["Sat", "Sun"].includes(new Intl.DateTimeFormat("en", {
    weekday: "short", timeZone: ontikTimeZone,
  }).format(now));
  const stale = weekday && (!data.latestNight ||
    now.getTime() - new Date(data.latestNight.run_at).getTime() > 36 * 60 * 60 * 1000);

  return (
    <>
      <Heading title="Today" />
      <div className="space-y-1 text-sm">
        <p className="text-muted-foreground">
          Last updated {data.latestSuccess ? `${formatDate(data.latestSuccess.run_at, "time")} (Dhaka time)` : "— no successful runs yet"}
        </p>
        {stale && <p role="status" className="font-medium text-destructive">
          {data.latestNight ? "The last successful night run was more than 36 hours ago." : "No successful night run has been recorded."}
        </p>}
      </div>
      <Panel title="Daily brief" action={<EntryEditor type="digests" data={data} />}>
        <ActivityList data={data} type="digests" entries={latest ? [latest] : []} showBrief />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Collection title="Open tasks" data={data} type="tasks" entries={data.tasks.filter(({ status }) => status !== "done")} />
        <Collection title="Newest documents and links" data={data} type="documents" entries={data.documents.slice(0, 8)} />
      </div>
      <Panel title="Open questions" action={<EntryEditor type="conversations" data={data} />}>
        {openQuestions.length ? <ul>{openQuestions.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
            <div className="min-w-0">
              <p className="whitespace-pre-wrap text-sm">{entry.open_question}</p>
              <p className="text-xs text-muted-foreground">{data.people.find(({ id }) => id === entry.person_id)?.name} · {formatDate(entry.date, "time")}</p>
            </div>
            <EntryEditor type="conversations" data={data} entry={entry} />
          </li>
        ))}</ul> : <Empty>No open questions.</Empty>}
      </Panel>
    </>
  );
}

function People({ data }: { data: Workspace }) {
  return (
    <>
      <Heading title="People" action={<EntryEditor data={data} type="people" />} />
      {data.people.length === 0 && <Empty>No people yet.</Empty>}
      <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {data.people.map((person) => {
          const conversations = data.conversations.filter(({ person_id }) => person_id === person.id);
          const latest = conversations[0];
          const instruction = conversations.find(({ instruction }) => instruction)?.instruction;
          const next = conversations.find(({ next_step }) => next_step)?.next_step;
          const docs = data.documents.filter(({ shared_by }) => shared_by === person.id);
          return (
            <Panel key={person.id}
              title={person.name}
              action={<Button variant="outline" size="sm" asChild><Link href={`/ontik/people/${person.id}`}>View history</Link></Button>}>
              <p className="text-sm text-muted-foreground">{[person.role, person.channel && label(person.channel)].filter(Boolean).join(" · ")}</p>
              {latest ? (
                <><p className="text-xs text-muted-foreground">{formatDate(latest.date, "time")}</p>
                  <p className="whitespace-pre-wrap text-sm">{latest.summary}</p></>
              ) : <Empty>No conversations yet.</Empty>}
              <FieldText name="My last instruction" value={instruction} />
              <FieldText name="Suggested next step" value={next} />
              {docs.length > 0 && <div className="space-y-1 text-sm">
                <p className="font-medium">Documents shared</p>
                <ul>{docs.slice(0, 3).map(({ id, title, url }) => <li key={id}><LinkOut href={url}>{title}</LinkOut></li>)}</ul>
              </div>}
              <FieldText name="Notes" value={person.notes} />
            </Panel>
          );
        })}
      </div>
    </>
  );
}

function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link href={to} className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
    <ArrowLeft className="size-4" />{children}
  </Link>;
}

function PersonDetail({ data, id }: { data: Workspace; id?: string }) {
  const person = data.people.find((entry) => entry.id === id);
  if (!person) return <><BackLink to="/ontik/people">People</BackLink><Empty>Person not found.</Empty></>;
  const defaults = { person: person.name, shared_by: person.name };
  return (
    <>
      <BackLink to="/ontik/people">People</BackLink>
      <Heading title={person.name} action={<EntryEditor data={data} type="people" entry={person} />} />
      <div className="space-y-1">
        <FieldText name="Role" value={person.role} />
        <FieldText name="Usual channel" value={person.channel && label(person.channel)} />
        <FieldText name="Notes" value={person.notes} />
      </div>
      <Collection title="Conversations" data={data} type="conversations" defaults={defaults}
        entries={data.conversations.filter(({ person_id }) => person_id === person.id)} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Collection title="Documents shared" data={data} type="documents" defaults={defaults}
          entries={data.documents.filter(({ shared_by }) => shared_by === person.id)} />
        <Collection title="Tasks" data={data} type="tasks" defaults={defaults}
          entries={data.tasks.filter(({ person_id }) => person_id === person.id)} />
      </div>
      <Collection title="Skills" data={data} type="skills" defaults={defaults}
        entries={data.skills.filter(({ person_id }) => person_id === person.id)} />
    </>
  );
}

function StatusGroups({ data, person, type }: { data: Workspace; person: Person; type: "tasks" | "skills" }) {
  const statuses = type === "tasks" ? taskStatuses : skillStatuses;
  const entries = data[type].filter(({ person_id }) => person_id === person.id);
  return (
    <div className="space-y-4">
      <EntryEditor type={type} data={data} defaults={{ person: person.name }} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {statuses.map((status) => (
          <Panel key={status} title={label(status)}>
            <ActivityList data={data} type={type} entries={entries.filter((entry) => entry.status === status)} />
          </Panel>
        ))}
      </div>
    </div>
  );
}

function Nourin({ data }: { data: Workspace }) {
  const person = data.people.find(({ name }) => name === "Nourin");
  if (!person) return <><Heading title="Nourin" /><Empty>Add Nourin in People to start the training tracker.</Empty></>;
  return (
    <>
      <Heading title="Nourin" />
      <Panel title="Ideas for next task"><TrainingIdeas key={person.id} ideas={person.training_ideas ?? ""} /></Panel>
      <Tabs defaultValue="skills">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="conversations">Conversations</TabsTrigger>
        </TabsList>
        <TabsContent value="skills"><StatusGroups data={data} person={person} type="skills" /></TabsContent>
        <TabsContent value="tasks"><StatusGroups data={data} person={person} type="tasks" /></TabsContent>
        <TabsContent value="documents">
          <Collection title="Documents shared" data={data} type="documents" defaults={{ shared_by: person.name }}
            entries={data.documents.filter(({ shared_by }) => shared_by === person.id)} />
        </TabsContent>
        <TabsContent value="conversations">
          <Collection title="Conversations" data={data} type="conversations" defaults={{ person: person.name }}
            entries={data.conversations.filter(({ person_id }) => person_id === person.id)} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function ProjectFields({ project }: { project: Project }) {
  return <>
    <FieldText name="PM" value={project.pm_name ?? "—"} />
    <FieldText name="Status" value={project.status ?? "—"} />
    <FieldText name="QA hours" value={project.qa_hours ?? "—"} />
    <FieldText name="Jira key" value={project.jira_key ?? "—"} />
    <FieldText name="Last updated" value={formatDate(project.updated_at, "time")} />
  </>;
}

function Projects({ data }: { data: Workspace }) {
  return (
    <>
      <Heading title="Projects" action={<EntryEditor data={data} type="projects" />} />
      {data.projects.length === 0 && <Empty>No projects yet.</Empty>}
      <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {data.projects.map((project) => (
          <Panel key={project.id} title={project.name}
            action={<Button variant="outline" size="sm" asChild><Link href={`/ontik/projects/${project.id}`}>View project</Link></Button>}>
            <ProjectFields project={project} />
          </Panel>
        ))}
      </div>
    </>
  );
}

function ProjectDetail({ data, id }: { data: Workspace; id?: string }) {
  const project = data.projects.find((entry) => entry.id === id);
  if (!project) return <><BackLink to="/ontik/projects">Projects</BackLink><Empty>Project not found.</Empty></>;
  const defaults = { project: project.name };
  return (
    <>
      <BackLink to="/ontik/projects">Projects</BackLink>
      <Heading title={project.name} action={<EntryEditor data={data} type="projects" entry={project} />} />
      <Panel title="Project details">
        <ProjectFields project={project} />
        <FieldText name="Summary" value={project.summary ?? "—"} />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Collection title="Documents" data={data} type="documents" defaults={defaults} entries={data.documents.filter(({ project_id }) => project_id === id)} />
        <Collection title="Jira tickets" data={data} type="jira_tickets" defaults={defaults} entries={data.jira_tickets.filter(({ project_id }) => project_id === id)} />
        <Collection title="Conversations" data={data} type="conversations" defaults={defaults} entries={data.conversations.filter(({ project_id }) => project_id === id)} />
        <Collection title="Tasks" data={data} type="tasks" defaults={defaults} entries={data.tasks.filter(({ project_id }) => project_id === id)} />
      </div>
    </>
  );
}

function Filter({ title, value, onChange, options }: {
  title: string; value: string; onChange: (value: string) => void; options: { id: string; name: string }[];
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
      {title}
      <select value={value} className={selectClass} onChange={(event) => onChange(event.target.value)}>
        <option value="">All</option>
        {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function Process({ data }: { data: Workspace }) {
  const [role, setRole] = useState("");
  const steps = data.process_steps.filter(({ owner_role }) => !role || owner_role === role);
  return (
    <>
      <Heading title="QA Process Flow" action={<EntryEditor type="process_steps" data={data} />} />
      <div className="w-fit"><Filter title="Role" value={role} onChange={setRole}
        options={processRoles.map((name) => ({ id: name, name }))} /></div>
      {steps.length === 0 && <Empty>No process steps to show.</Empty>}
      <ol className="space-y-4 border-l pl-4">
        {steps.map((step) => (
          <li key={step.id}>
            <Panel title={`${step.step_no}. ${step.title}`} action={<EntryEditor type="process_steps" data={data} entry={step} />}>
              <FieldText name="Owner" value={step.owner_role} />
              <FieldText name="Inputs" value={step.input_docs.join(", ") || "—"} />
              <FieldText name="Template" value={step.template_name ?? "—"} />
              <FieldText name="Drive folder" value={step.drive_folder ?? "—"} />
              <FieldText name="Checklist" value={step.checklist_ids.join(", ") || "—"} />
              <details className="group rounded-md border p-2 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-2">
                  <ChevronDown className="size-4 group-open:rotate-180" />Step details
                </summary>
                <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{step.notes ?? "No additional details."}</p>
              </details>
            </Panel>
          </li>
        ))}
      </ol>
    </>
  );
}

function Timeline({ data }: { data: Workspace }) {
  const [person, setPerson] = useState("");
  const [project, setProject] = useState("");
  const [addType, setAddType] = useState<ActivityType>("conversations");
  const selectedName = data.people.find(({ id }) => id === person)?.name.toLowerCase();
  const items = [
    ...data.conversations.map((entry) => ({ type: "conversations" as const, entry, date: entry.date, person: entry.person_id, project: entry.project_id })),
    ...data.documents.map((entry) => ({ type: "documents" as const, entry, date: entry.date, person: entry.shared_by, project: entry.project_id })),
    ...data.tasks.map((entry) => ({ type: "tasks" as const, entry, date: entry.assigned_date, person: entry.person_id, project: entry.project_id })),
    ...data.skills.map((entry) => ({ type: "skills" as const, entry, date: entry.date, person: entry.person_id, project: null })),
    ...data.jira_tickets.map((entry) => ({ type: "jira_tickets" as const, entry, date: entry.updated_at,
      person: entry.assignee?.toLowerCase() === selectedName ? person : null, project: entry.project_id })),
    ...data.projects.map((entry) => ({ type: "projects" as const, entry, date: entry.updated_at,
      person: entry.pm_name?.toLowerCase() === selectedName ? person : null, project: entry.id })),
    ...data.digests.map((entry) => ({ type: "digests" as const, entry, date: entry.date, person: null, project: null })),
  ].filter((item) => (!person || person === item.person) && (!project || project === item.project))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return (
    <>
      <Heading title="Timeline" />
      <div className="flex flex-wrap items-end gap-3">
        <Filter title="Person" value={person} onChange={setPerson} options={data.people} />
        <Filter title="Project" value={project} onChange={setProject} options={data.projects} />
        <div className="flex flex-wrap items-end gap-2 sm:ml-auto">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Entry type
            <select className={selectClass} value={addType} onChange={(event) => setAddType(event.target.value as ActivityType)}>
              <option value="conversations">Conversation</option><option value="documents">Document</option>
              <option value="tasks">Task</option><option value="skills">Skill</option>
              <option value="jira_tickets">Jira ticket</option><option value="digests">Brief</option>
            </select>
          </label>
          <EntryEditor key={addType} type={addType} data={data} defaults={{
            person: data.people.find(({ id }) => id === person)?.name ?? "",
            shared_by: data.people.find(({ id }) => id === person)?.name ?? "",
            project: data.projects.find(({ id }) => id === project)?.name ?? "",
          }} />
        </div>
      </div>
      <Panel title="Activity">
        {items.length ? <ul>{items.map((item) => <ActivityRow key={`${item.type}-${item.entry.id}`} data={data} item={item} />)}</ul>
          : <Empty>No activity matches these filters.</Empty>}
      </Panel>
    </>
  );
}
