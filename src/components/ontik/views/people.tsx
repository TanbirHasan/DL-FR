"use client";

import Link from "next/link";
import { useState } from "react";
import type { ComponentType } from "react";
import { FileText, ListChecks, MessageSquare, MessagesSquare, Search, Sparkles, Ticket, Users, Video } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDate, label, relativeTime } from "@/lib/ontik";
import type { Person, Question, Task, Workspace } from "@/lib/ontik";
import {
  Avatar, Card, Chip, ChecklistItem, EmptyState, ExternalText, Field, LinkChip, Meta, Page, PageHeader, Panel,
  StatusBadge, TimelineItem, type,
} from "../ds";
import { ontikApi, useOntikMutation } from "../data";
import { Drawer, EntryEditor, selectClass, TextArea } from "../forms";
import { cn } from "@/lib/utils";

export const channelIcon: Record<string, ComponentType<{ className?: string }>> = {
  discord: MessageSquare, jira: Ticket, meeting: Video,
};

export function ChannelLabel({ channel }: { channel: string | null }) {
  if (!channel) return null;
  const Icon = channelIcon[channel] ?? MessagesSquare;
  return <span className="inline-flex items-center gap-1.5"><Icon className="size-3.5" aria-hidden="true" />{label(channel)}</span>;
}

/* ------------------------------ People grid ------------------------------ */

export function People({ data }: { data: Workspace }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const people = data.people.filter(({ name, role }) => !needle || `${name} ${role ?? ""}`.toLowerCase().includes(needle));
  const add = <EntryEditor type="people" data={data} />;
  return (
    <Page>
      <PageHeader title="People" subtitle="Everyone you work with, their open tasks and your latest conversation." actions={add} />
      {data.people.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Search people" placeholder="Search by name or role" value={query}
            onChange={(event) => setQuery(event.target.value)} className="h-9 pl-8" />
        </div>
      )}
      {data.people.length === 0 ? (
        <EmptyState icon={Users} title="No people yet" message="Add the people you work with to track their tasks, documents and conversations." action={add} />
      ) : people.length === 0 ? (
        <EmptyState icon={Search} title="No matches" message={`Nobody matches “${query}”. Try a different name or role.`} compact />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {people.map((person) => <PersonCard key={person.id} person={person} data={data} />)}
        </ul>
      )}
    </Page>
  );
}

function PersonCard({ person, data }: { person: Person; data: Workspace }) {
  const open = data.tasks.filter(({ person_id, status }) => person_id === person.id && status !== "done").length;
  const last = data.conversations.find(({ person_id }) => person_id === person.id);
  return (
    <Card as="li" interactive className="relative flex flex-col gap-4 focus-within:ring-2 focus-within:ring-ring">
      <div className="flex items-center gap-3">
        <Avatar name={person.name} size="lg" />
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">
            <Link href={`/ontik/people/${person.id}`} className="outline-none after:absolute after:inset-0 after:rounded-xl">{person.name}</Link>
          </h2>
          <p className={cn(type.caption, "flex flex-wrap items-center gap-x-2")}>
            <Meta items={[person.role, person.channel && <ChannelLabel key="c" channel={person.channel} />]} />
          </p>
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className={cn("text-2xl font-semibold", type.num)}>{open}</span>
        <span className={type.caption}>open {open === 1 ? "task" : "tasks"}</span>
      </div>
      <div className="mt-auto border-t pt-3">
        {last ? (
          <>
            <p className={type.label}>Last conversation · {relativeTime(last.date)}</p>
            <p className="mt-1 line-clamp-2 text-sm">{last.summary}</p>
          </>
        ) : <p className={type.caption}>No conversations yet.</p>}
      </div>
    </Card>
  );
}

/* ------------------------------ Shared pieces ---------------------------- */

/** Open questions as a checklist; ticking one opens a drawer to write the answer. */
export function QuestionList({ data, questions, emptyTitle, emptyMessage, action }: {
  data: Workspace; questions: Question[]; emptyTitle: string; emptyMessage: string; action?: React.ReactNode;
}) {
  const [answering, setAnswering] = useState<Question | null>(null);
  const reopen = useOntikMutation((id: string) => ontikApi.patchQuestion(id, { status: "open" }), { success: "Question reopened" });
  const sorted = [...questions].sort((a, b) => Number(a.status === "answered") - Number(b.status === "answered"));
  if (!sorted.length) return <EmptyState compact icon={ListChecks} title={emptyTitle} message={emptyMessage} action={action} />;
  return (
    <>
      <div className="divide-y">
        {sorted.map((item) => {
          const project = data.projects.find(({ id }) => id === item.project_id)?.name;
          const answered = item.status === "answered";
          return (
            <ChecklistItem key={item.id} checked={answered} disabled={reopen.isPending}
              onChange={(checked) => { if (checked) setAnswering(item); else reopen.mutate(item.id); }}
              description={answered ? (
                <div className="space-y-1">
                  <p className="whitespace-pre-wrap text-foreground">{item.answer ?? "Marked answered without a written answer."}</p>
                  {item.answered_at && <p className={type.caption}>Answered {formatDate(item.answered_at, "time")}</p>}
                </div>
              ) : project ? <span className={type.caption}>{project}</span> : undefined}>
              {item.question}
            </ChecklistItem>
          );
        })}
      </div>
      {answering && <AnswerDrawer key={answering.id} question={answering} onClose={() => setAnswering(null)} />}
    </>
  );
}

function AnswerDrawer({ question, onClose }: { question: Question; onClose: () => void }) {
  const [answer, setAnswer] = useState(question.answer ?? "");
  const save = useOntikMutation(
    () => ontikApi.patchQuestion(question.id, { status: "answered", answer: answer.trim() || null }),
    { success: "Question answered", silentError: true, onSuccess: onClose },
  );
  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Answer question" description={question.question}
      submitLabel="Mark answered" onSubmit={() => save.mutate()} pending={save.isPending} error={save.error}>
      <TextArea label="Answer" value={answer} onChange={setAnswer} rows={5} hint="Optional. Write what you found out." />
    </Drawer>
  );
}

function TaskGroups({ data, tasks, person }: { data: Workspace; tasks: Task[]; person: Person }) {
  const update = useOntikMutation((v: { id: string; status: string }) => ontikApi.patchTask(v.id, { status: v.status }), { success: "Task updated" });
  const groups = ["open", "doing", "done"] as const;
  if (!tasks.length) {
    return <EmptyState compact icon={ListChecks} title="No tasks yet" message={`Assign ${person.name} something to work on.`}
      action={<EntryEditor type="tasks" data={data} defaults={{ person: person.name }} />} />;
  }
  return (
    <div className="space-y-5">
      {groups.map((status) => {
        const items = tasks.filter((task) => task.status === status);
        if (!items.length) return null;
        return (
          <div key={status} className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <StatusBadge value={status} /><span className={cn(type.caption, type.num)}>{items.length}</span>
            </h3>
            <ul className="divide-y rounded-lg border">
              {items.map((task) => (
                <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className={type.caption}>
                      <Meta items={[
                        data.projects.find(({ id }) => id === task.project_id)?.name,
                        task.due_date && `Due ${formatDate(task.due_date)}`,
                        `Assigned ${formatDate(task.assigned_date)}`,
                      ]} />
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <select aria-label={`Status of ${task.title}`} className={cn(selectClass, "h-8 w-auto")} value={task.status}
                      disabled={update.isPending} onChange={(event) => update.mutate({ id: task.id, status: event.target.value })}>
                      {groups.map((value) => <option key={value} value={value}>{label(value)}</option>)}
                    </select>
                    <EntryEditor type="tasks" data={data} entry={task} iconOnly />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------ Person page ------------------------------ */

export function PersonDetail({ data, id }: { data: Workspace; id?: string }) {
  const person = data.people.find((entry) => entry.id === id);
  if (!person) {
    return (
      <Page>
        <PageHeader title="Person not found" back={{ to: "/ontik/people", label: "People" }} />
        <EmptyState icon={Users} title="We could not find this person" message="They may have been removed. Go back to the list to pick someone else." />
      </Page>
    );
  }
  const defaults = { person: person.name, shared_by: person.name };
  const tasks = data.tasks.filter(({ person_id }) => person_id === person.id);
  const docs = data.documents.filter(({ shared_by }) => shared_by === person.id);
  const conversations = data.conversations.filter(({ person_id }) => person_id === person.id);
  const skills = data.skills.filter(({ person_id }) => person_id === person.id);
  const questions = data.questions.filter(({ person_id }) => person_id === person.id);

  return (
    <Page>
      <PageHeader
        back={{ to: "/ontik/people", label: "People" }}
        leading={<Avatar name={person.name} size="xl" />}
        title={person.name}
        subtitle={person.role ?? undefined}
        actions={<EntryEditor type="people" data={data} entry={person} />}
        meta={<Meta items={[person.channel && <ChannelLabel key="c" channel={person.channel} />, person.notes]} />}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Tasks" icon={ListChecks} action={<EntryEditor type="tasks" data={data} defaults={defaults} />}>
          <TaskGroups data={data} tasks={tasks} person={person} />
        </Panel>
        <Panel title="Questions to ask" icon={Sparkles}
          action={<EntryEditor type="questions" data={data} defaults={defaults} buttonLabel="Ask a question" />}>
          <QuestionList data={data} questions={questions} emptyTitle="Nothing to ask yet"
            emptyMessage={`Note down things to ask ${person.name} so you do not forget.`} />
        </Panel>
        <Panel title="Documents shared" icon={FileText} action={<EntryEditor type="documents" data={data} defaults={defaults} />}>
          {docs.length ? (
            <ul className="space-y-3">
              {docs.map((doc) => (
                <li key={doc.id} className="space-y-1">
                  <LinkChip url={doc.url} title={doc.title} />
                  <p className={type.caption}>
                    <Meta items={[formatDate(doc.date, "time"), data.projects.find(({ id: pid }) => pid === doc.project_id)?.name, doc.note]} />
                  </p>
                </li>
              ))}
            </ul>
          ) : <EmptyState compact icon={FileText} title="No documents yet" message="Links shared by this person will appear here."
            action={<EntryEditor type="documents" data={data} defaults={defaults} />} />}
        </Panel>
        <Panel title="Skills" icon={Sparkles} action={<EntryEditor type="skills" data={data} defaults={defaults} />}>
          {skills.length ? (
            <ul className="divide-y">
              {skills.map((skill) => (
                <li key={skill.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{skill.skill}</p>
                    <p className={type.caption}><Meta items={[formatDate(skill.date), skill.note]} /></p>
                  </div>
                  <div className="flex items-center gap-1">
                    <StatusBadge value={skill.status} />
                    <EntryEditor type="skills" data={data} entry={skill} iconOnly />
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState compact icon={Sparkles} title="No skills tracked" message="Track what this person is learning and where they are with it."
            action={<EntryEditor type="skills" data={data} defaults={defaults} />} />}
        </Panel>
      </div>
      <Panel title="Conversations" icon={MessagesSquare} action={<EntryEditor type="conversations" data={data} defaults={defaults} />}>
        {conversations.length ? (
          <ol>
            {conversations.map((item, index) => (
              <TimelineItem key={item.id} tone="info" icon={channelIcon[item.channel]} last={index === conversations.length - 1}
                title={<span className="inline-flex flex-wrap items-center gap-2">{label(item.channel)} conversation
                  {item.project_id && <Chip>{data.projects.find(({ id: pid }) => pid === item.project_id)?.name}</Chip>}</span>}
                meta={formatDate(item.date, "time")}
                action={<EntryEditor type="conversations" data={data} entry={item} iconOnly />}>
                <p className="whitespace-pre-wrap">{item.summary}</p>
                <dl className="grid gap-2 sm:grid-cols-3">
                  <Field label="My instruction" value={item.instruction} />
                  <Field label="Next step" value={item.next_step} />
                  <Field label="Open question" value={item.open_question} />
                </dl>
                {/^https?:\/\//i.test(item.source_ref) && <ExternalText href={item.source_ref}>Open source</ExternalText>}
              </TimelineItem>
            ))}
          </ol>
        ) : <EmptyState compact icon={MessagesSquare} title="No conversations yet" message="Log what you discussed so the history is easy to find."
          action={<EntryEditor type="conversations" data={data} defaults={defaults} />} />}
      </Panel>
    </Page>
  );
}
