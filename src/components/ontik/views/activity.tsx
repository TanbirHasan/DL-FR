"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { CheckSquare, FileText, FolderKanban, HelpCircle, MessageSquare, Newspaper, Sparkles, Ticket } from "lucide-react";
import { formatDate, label, relativeTime } from "@/lib/ontik";
import type { Entries, Workspace } from "@/lib/ontik";
import { Chip, ExternalText, Meta, StatusBadge, TimelineItem } from "../ds";
import type { Tone } from "../ds";
import { EntryEditor } from "../forms";

export type ActivityType = "conversations" | "documents" | "tasks" | "skills" | "jira_tickets" | "digests" | "projects" | "questions";
export type ActivityEntry = {
  [K in ActivityType]: { key: string; type: K; entry: Entries[K]; date: string; person: string | null; project: string | null };
}[ActivityType];

export const activityMeta: Record<ActivityType, { label: string; icon: ComponentType<{ className?: string }>; tone: Tone }> = {
  conversations: { label: "Conversation", icon: MessageSquare, tone: "info" },
  documents: { label: "Document", icon: FileText, tone: "accent" },
  tasks: { label: "Task", icon: CheckSquare, tone: "warning" },
  skills: { label: "Skill", icon: Sparkles, tone: "success" },
  jira_tickets: { label: "Jira ticket", icon: Ticket, tone: "info" },
  digests: { label: "Brief", icon: Newspaper, tone: "neutral" },
  projects: { label: "Project update", icon: FolderKanban, tone: "accent" },
  questions: { label: "Question", icon: HelpCircle, tone: "warning" },
};

/** Every record that happened at a moment in time, newest first. */
export function buildActivity(data: Workspace): ActivityEntry[] {
  const pmId = (name: string | null) => data.people.find((person) => person.name.toLowerCase() === name?.toLowerCase())?.id ?? null;
  const items: ActivityEntry[] = [
    ...data.conversations.map((entry) => ({ key: `c-${entry.id}`, type: "conversations" as const, entry, date: entry.date, person: entry.person_id, project: entry.project_id })),
    ...data.documents.map((entry) => ({ key: `d-${entry.id}`, type: "documents" as const, entry, date: entry.date, person: entry.shared_by, project: entry.project_id })),
    ...data.tasks.map((entry) => ({
      key: `t-${entry.id}`, type: "tasks" as const, entry, date: entry.completed_at ?? entry.assigned_date,
      person: entry.person_id, project: entry.project_id,
    })),
    ...data.skills.map((entry) => ({ key: `s-${entry.id}`, type: "skills" as const, entry, date: entry.date, person: entry.person_id, project: null })),
    ...data.jira_tickets.map((entry) => ({ key: `j-${entry.id}`, type: "jira_tickets" as const, entry, date: entry.updated_at, person: pmId(entry.assignee), project: entry.project_id })),
    ...data.projects.map((entry) => ({ key: `p-${entry.id}`, type: "projects" as const, entry, date: entry.updated_at, person: pmId(entry.pm_name), project: entry.id })),
    ...data.digests.map((entry) => ({ key: `g-${entry.id}`, type: "digests" as const, entry, date: entry.date, person: null, project: null })),
    ...data.questions.map((entry) => ({ key: `q-${entry.id}`, type: "questions" as const, entry, date: entry.created_at, person: entry.person_id, project: entry.project_id })),
  ];
  return items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function Line({ name, children }: { name: string; children: ReactNode }) {
  if (!children) return null;
  return <p className="text-sm"><span className="font-medium text-muted-foreground">{name}: </span>{children}</p>;
}

export function ActivityRow({ item, data, compact, last, editable }: {
  item: ActivityEntry; data: Workspace; compact?: boolean; last?: boolean; editable?: boolean;
}) {
  const person = data.people.find(({ id }) => id === item.person);
  const project = data.projects.find(({ id }) => id === item.project);
  const { icon, tone } = activityMeta[item.type];
  const clamp = compact ? "line-clamp-2" : "whitespace-pre-wrap";
  let title: ReactNode;
  let detail: ReactNode = null;
  let badge: ReactNode = null;
  let time = relativeTime(item.date);

  switch (item.type) {
    case "conversations": {
      const { entry } = item;
      title = person ? <>Spoke with <Link href={`/ontik/people/${person.id}`} className="underline-offset-4 hover:underline">{person.name}</Link></> : "Conversation";
      badge = <Chip>{label(entry.channel)}</Chip>;
      detail = <>
        <p className={`text-sm ${clamp}`}>{entry.summary}</p>
        {!compact && <>
          <Line name="Instruction">{entry.instruction}</Line>
          <Line name="Next step">{entry.next_step}</Line>
          <Line name="Open question">{entry.open_question}</Line>
          {/^https?:\/\//i.test(entry.source_ref) && <ExternalText href={entry.source_ref}>Open source</ExternalText>}
        </>}
      </>;
      break;
    }
    case "documents": {
      const { entry } = item;
      title = <>{person ? `${person.name} shared ` : "Shared "}<ExternalText href={entry.url}>{entry.title}</ExternalText></>;
      detail = entry.note && !compact ? <p className="text-sm">{entry.note}</p> : null;
      break;
    }
    case "tasks": {
      const { entry } = item;
      title = <>{entry.status === "done" ? "Completed" : "Task"}: {entry.title}</>;
      badge = <StatusBadge value={entry.status} />;
      time = entry.completed_at ? relativeTime(entry.completed_at) : `assigned ${formatDate(entry.assigned_date)}`;
      detail = <>
        {entry.due_date && !compact && <Line name="Due">{formatDate(entry.due_date)}</Line>}
        {entry.note && <p className={`text-sm ${clamp}`}>{entry.note}</p>}
      </>;
      break;
    }
    case "skills": {
      const { entry } = item;
      title = <>Skill: {entry.skill}</>;
      badge = <StatusBadge value={entry.status} />;
      detail = entry.note && !compact ? <p className="text-sm">{entry.note}</p> : null;
      break;
    }
    case "jira_tickets": {
      const { entry } = item;
      title = <ExternalText href={entry.url}>{entry.key} · {entry.title}</ExternalText>;
      badge = <Chip>{entry.status}</Chip>;
      detail = <Line name="Assignee">{entry.assignee}</Line>;
      break;
    }
    case "digests": {
      const { entry } = item;
      title = `${label(entry.kind)} brief`;
      time = formatDate(entry.date);
      detail = <Link href="/ontik" className="text-sm text-[var(--ont-info-fg)] underline underline-offset-4">Open on Today</Link>;
      break;
    }
    case "projects": {
      const { entry } = item;
      title = <Link href={`/ontik/projects/${entry.id}`} className="underline-offset-4 hover:underline">{entry.name} updated</Link>;
      badge = entry.stage || entry.status ? <StatusBadge value={entry.stage ?? entry.status ?? ""} /> : null;
      detail = entry.tagline ? <p className="text-sm text-muted-foreground">{entry.tagline}</p> : null;
      break;
    }
    case "questions": {
      const { entry } = item;
      title = <>Question: {entry.question}</>;
      badge = <StatusBadge value={entry.status} />;
      detail = entry.answer ? <Line name="Answer">{entry.answer}</Line> : null;
      break;
    }
  }

  const action = editable && item.type !== "digests" ? (
    <EntryEditor type={item.type} data={data} entry={item.entry as never} />
  ) : null;

  return (
    <TimelineItem
      title={<span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">{title}{badge}</span>}
      icon={icon}
      tone={tone}
      last={last}
      action={action}
      meta={<Meta items={[time, item.type !== "conversations" && item.type !== "documents" ? person?.name : null, project?.name]} />}
    >
      {detail}
    </TimelineItem>
  );
}
