"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, FolderKanban, HelpCircle, ListTodo, Newspaper, Sparkles } from "lucide-react";
import { formatDate, isOverdue, label, ontikTimeZone, parseBrief, relativeTime } from "@/lib/ontik";
import type { Workspace } from "@/lib/ontik";
import { Chip, EmptyState, Meta, Page, PageHeader, Panel, Prose, Stat, StatusBadge, toneClass, type Tone } from "../ds";
import { EntryEditor } from "../forms";
import { ActivityRow, buildActivity } from "./activity";
import { cn } from "@/lib/utils";

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
};
// A minute-resolution clock so "last updated" and the stale warning stay honest without re-rendering every second.
const minute = () => Math.floor(Date.now() / 60_000) * 60_000;

export function Today({ data }: { data: Workspace }) {
  const now = useSyncExternalStore(subscribe, minute, () => 0);
  const nourin = data.people.find(({ name }) => name === "Nourin");
  const openTasks = data.tasks.filter(({ status }) => status !== "done");
  const overdue = openTasks.filter(isOverdue);
  const nourinActive = data.tasks.filter(({ person_id, status, kind }) => person_id === nourin?.id && status !== "done" && kind === "current");
  const activeProjects = data.projects.filter(({ stage, status }) => (stage ?? status ?? "").toLowerCase() === "active");
  const openQuestions = data.questions.filter(({ status }) => status === "open");
  const conversationQuestions = data.conversations.filter(({ open_question }) => open_question).slice(0, 5);
  const brief = data.digests[0];

  const weekday = !["Sat", "Sun"].includes(new Intl.DateTimeFormat("en", { weekday: "short", timeZone: ontikTimeZone }).format(now || undefined));
  const stale = now > 0 && weekday && (!data.latestNight || now - Date.parse(data.latestNight.run_at) > 36 * 3_600_000);

  const attention = (() => {
    const rows: { key: string; tone: Tone; title: string; meta: (string | null)[]; href: string; kind: string }[] = [];
    for (const task of overdue) {
      rows.push({
        key: `t-${task.id}`, tone: "danger", kind: "Overdue", title: task.title, href: `/ontik/people/${task.person_id}`,
        meta: [data.people.find(({ id }) => id === task.person_id)?.name ?? null, task.due_date ? `due ${formatDate(task.due_date)}` : null],
      });
    }
    for (const question of openQuestions) {
      rows.push({
        key: `q-${question.id}`, tone: "warning", kind: "Question", title: question.question,
        href: question.person_id ? `/ontik/people/${question.person_id}` : question.project_id ? `/ontik/projects/${question.project_id}` : "/ontik",
        meta: [data.people.find(({ id }) => id === question.person_id)?.name ?? null, data.projects.find(({ id }) => id === question.project_id)?.name ?? null],
      });
    }
    for (const conversation of conversationQuestions) {
      rows.push({
        key: `c-${conversation.id}`, tone: "warning", kind: "Open question", title: conversation.open_question ?? "",
        href: `/ontik/people/${conversation.person_id}`,
        meta: [data.people.find(({ id }) => id === conversation.person_id)?.name ?? null, relativeTime(conversation.date)],
      });
    }
    return rows;
  })();

  const activity = useMemo(() => buildActivity(data).slice(0, 10), [data]);
  const blocks = brief ? parseBrief(brief.body_markdown) : [];

  return (
    <Page>
      <PageHeader
        title="Today"
        subtitle={new Intl.DateTimeFormat("en", { dateStyle: "full", timeZone: ontikTimeZone }).format(now || undefined)}
        actions={<EntryEditor type="conversations" data={data} buttonLabel="Log conversation" />}
        meta={<>
          <span className="text-muted-foreground">
            {data.latestSuccess ? `Updated ${relativeTime(data.latestSuccess.run_at, now || undefined)} · ${formatDate(data.latestSuccess.run_at, "time")} Dhaka` : "No successful runs yet"}
          </span>
          {stale && (
            <span role="status" className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", toneClass.danger)}>
              <AlertTriangle className="size-3.5" aria-hidden="true" />
              {data.latestNight ? "Last night run was over 36 hours ago" : "No night run recorded"}
            </span>
          )}
        </>}
      />

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open tasks" value={openTasks.length} icon={ListTodo} tone="info" href="/ontik/timeline"
          hint={overdue.length ? `${overdue.length} overdue` : "None overdue"} />
        <Stat label="Nourin in progress" value={nourinActive.length} icon={Sparkles} tone="warning" href="/ontik/nourin"
          hint={nourin ? "Current tasks" : "Add Nourin in People"} />
        <Stat label="Active projects" value={activeProjects.length} icon={FolderKanban} tone="success" href="/ontik/projects"
          hint={`${data.projects.length} in total`} />
        <Stat label="Open questions" value={openQuestions.length + conversationQuestions.length} icon={HelpCircle} tone="accent"
          hint="Waiting for an answer" />
      </section>

      <Panel
        title="Latest brief"
        icon={Newspaper}
        description={brief ? `${label(brief.kind)} brief · ${formatDate(brief.date)}` : undefined}
        action={<EntryEditor type="digests" data={data} entry={brief} buttonLabel={brief ? undefined : "Add brief"} />}
      >
        {!brief ? (
          <EmptyState icon={Newspaper} title="No brief yet" message="The nightly run adds a brief here. You can also paste one in by hand."
            action={<EntryEditor type="digests" data={data} buttonLabel="Add brief" variant="default" />} />
        ) : blocks.length === 0 ? (
          <Prose>{brief.body_markdown}</Prose>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {blocks.map((block) => (
              <div key={block.title} className="min-w-0 rounded-lg border bg-muted/20 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Chip tone={block.tone}>{block.title}</Chip>
                </div>
                <Prose>{block.body}</Prose>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Needs attention" icon={AlertTriangle} description="Overdue tasks and unanswered questions">
          {attention.length === 0 ? (
            <EmptyState compact icon={CheckCircle2} title="You're clear" message="No overdue tasks or open questions right now." />
          ) : (
            <ul className="divide-y">
              {attention.slice(0, 8).map((row) => (
                <li key={row.key}>
                  <Link href={row.href} className="flex items-start gap-3 rounded-lg px-1 py-3 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring">
                    <Chip tone={row.tone} className="mt-0.5 shrink-0">{row.kind}</Chip>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-medium">{row.title}</span>
                      <span className="text-xs text-muted-foreground"><Meta items={row.meta} /></span>
                    </span>
                  </Link>
                </li>
              ))}
              {attention.length > 8 && <li className="px-1 pt-3 text-xs text-muted-foreground">+{attention.length - 8} more</li>}
            </ul>
          )}
        </Panel>

        <Panel title="Recent activity" description="Newest first" action={<Link href="/ontik/timeline" className="text-sm text-[var(--ont-info-fg)] underline underline-offset-4">Full timeline</Link>}>
          {activity.length === 0 ? (
            <EmptyState compact title="No activity yet" message="Conversations, tasks and documents will show up here."
              action={<EntryEditor type="conversations" data={data} buttonLabel="Log conversation" />} />
          ) : (
            <ul>
              {activity.map((item, index) => (
                <ActivityRow key={item.key} item={item} data={data} compact last={index === activity.length - 1} />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {openTasks.length > 0 && (
        <Panel title="Open tasks" icon={ListTodo} description={`${openTasks.length} open`}>
          <ul className="divide-y">
            {openTasks.slice(0, 8).map((task) => {
              const person = data.people.find(({ id }) => id === task.person_id);
              const project = data.projects.find(({ id }) => id === task.project_id);
              return (
                <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-xs text-muted-foreground"><Meta items={[person?.name, project?.name, task.due_date ? `due ${formatDate(task.due_date)}` : null]} /></p>
                  </div>
                  <StatusBadge value={isOverdue(task) ? "overdue" : task.status} tone={isOverdue(task) ? "danger" : undefined} />
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </Page>
  );
}
