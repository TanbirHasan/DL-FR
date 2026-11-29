"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Clock, FolderKanban, Search, Timer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDate, list, relativeTime, stages } from "@/lib/ontik";
import type { Project, Workspace } from "@/lib/ontik";
import { Avatar, Card, Chip, EmptyState, Page, PageHeader, StatusBadge } from "../ds";
import { EntryEditor, selectClass } from "../forms";

const sorts = {
  updated: "Recently updated",
  name: "Name (A–Z)",
  priority: "Priority",
  hours: "QA hours",
} as const;
type Sort = keyof typeof sorts;
const priorityRank: Record<string, number> = { high: 0, medium: 1, low: 2 };

const stageOf = (project: Project) => project.stage ?? project.status ?? "";

export function Projects({ data }: { data: Workspace }) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");
  const [sort, setSort] = useState<Sort>("updated");

  const stageOptions = useMemo(() => {
    const used = data.projects.map(stageOf).filter(Boolean);
    return [...new Set([...stages, ...used])];
  }, [data.projects]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return data.projects
      .filter((project) => (!stage || stageOf(project) === stage)
        && (!needle || [project.name, project.tagline, project.client_name, project.pm_name, project.jira_key]
          .some((value) => value?.toLowerCase().includes(needle))))
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "priority") return (priorityRank[a.priority ?? ""] ?? 3) - (priorityRank[b.priority ?? ""] ?? 3) || a.name.localeCompare(b.name);
        if (sort === "hours") return (b.qa_hours ?? -1) - (a.qa_hours ?? -1);
        return Date.parse(b.updated_at) - Date.parse(a.updated_at);
      });
  }, [data.projects, query, stage, sort]);

  return (
    <Page>
      <PageHeader
        title="Projects"
        subtitle={`${data.projects.length} ${data.projects.length === 1 ? "project" : "projects"} in the workspace`}
        actions={<EntryEditor type="projects" data={data} variant="default" buttonLabel="Add project" />}
      />

      <div className="flex flex-wrap items-end gap-3" role="search">
        <div className="relative min-w-52 flex-1 sm:max-w-sm">
          <label htmlFor="project-search" className="sr-only">Search projects</label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="project-search" type="search" value={query} placeholder="Search name, client, PM or Jira key"
            className="h-9 pl-9" onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="grid gap-1">
          <label htmlFor="project-stage" className="text-xs font-medium text-muted-foreground">Stage</label>
          <select id="project-stage" className={`${selectClass} sm:w-40`} value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="">All stages</option>
            {stageOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="project-sort" className="text-xs font-medium text-muted-foreground">Sort by</label>
          <select id="project-sort" className={`${selectClass} sm:w-44`} value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {Object.entries(sorts).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </div>
      </div>

      {data.projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects yet" message="Add your first project, or let the nightly run create them."
          action={<EntryEditor type="projects" data={data} variant="default" buttonLabel="Add project" />} />
      ) : shown.length === 0 ? (
        <EmptyState icon={Search} title="No projects match" message="Try a different search or clear the stage filter."
          action={<button type="button" className="text-sm text-[var(--ont-info-fg)] underline underline-offset-4" onClick={() => { setQuery(""); setStage(""); }}>Clear filters</button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((project) => <ProjectCard key={project.id} project={project} />)}
        </ul>
      )}
    </Page>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const facts = list(project.key_facts_json).slice(0, 3);
  const stage = stageOf(project);
  return (
    <Card as="li" interactive className="relative flex flex-col gap-4 focus-within:ring-2 focus-within:ring-ring">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight">
            <Link href={`/ontik/projects/${project.id}`} className="outline-none before:absolute before:inset-0 before:rounded-xl">
              {project.name}
            </Link>
          </h2>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">
            {project.tagline ?? (project.summary ? project.summary : "No description yet.")}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {stage ? <StatusBadge value={stage} /> : <Chip>No stage</Chip>}
          {project.priority && <StatusBadge value={project.priority} kind="priority" />}
        </div>
      </div>

      {facts.length > 0 && (
        <dl className="grid grid-cols-3 gap-2">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0 rounded-lg bg-muted/40 px-2.5 py-2">
              <dt className="truncate text-[0.7rem] text-muted-foreground">{fact.label}</dt>
              <dd className="truncate text-sm font-semibold tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3 text-xs text-muted-foreground">
        <span className="inline-flex min-w-0 items-center gap-2">
          {project.pm_name ? <><Avatar name={project.pm_name} size="sm" /><span className="truncate text-foreground">{project.pm_name}</span></> : "No PM"}
        </span>
        <span className="inline-flex items-center gap-3">
          {project.jira_key && <Chip>{project.jira_key}</Chip>}
          {project.qa_hours != null && <span className="inline-flex items-center gap-1 tabular-nums"><Timer className="size-3.5" aria-hidden="true" />{project.qa_hours}h QA</span>}
          <span className="inline-flex items-center gap-1" title={formatDate(project.updated_at, "time")}>
            <Clock className="size-3.5" aria-hidden="true" />{relativeTime(project.updated_at)}
          </span>
        </span>
      </div>
    </Card>
  );
}
