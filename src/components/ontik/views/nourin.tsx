"use client";

import { useState } from "react";
import { CalendarDays, CheckCircle2, CircleHelp, FileText, Lightbulb, Loader, Plus, Rocket, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { dayKey, formatDate, formatDay, isOverdue, label, relativeTime, skillStatuses } from "@/lib/ontik";
import type { Person, Skill, Task, Workspace } from "@/lib/ontik";
import {
  Avatar, Chip, EmptyState, LinkChip, Meta, Page, PageHeader, Panel, Stat, StatusBadge, type,
} from "../ds";
import { ontikApi, todayKey, useOntikMutation } from "../data";
import { Drawer, EntryEditor, selectClass, TextArea } from "../forms";
import { QuestionList } from "./people";

const DAY = 86_400_000;

function ideaLines(ideas: string | null) {
  return (ideas ?? "").split(/\r?\n/)
    .map((raw, index) => ({ raw, index, text: raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim() }))
    .filter(({ text }) => text);
}

export function Nourin({ data }: { data: Workspace }) {
  const person = data.people.find(({ name }) => name === "Nourin");
  if (!person) {
    return (
      <Page>
        <PageHeader title="Nourin" subtitle="Training tracker" />
        <EmptyState icon={Sparkles} title="Add Nourin to start the tracker"
          message="Add Nourin in People first. Her tasks, skills and questions will then show up here."
          action={<EntryEditor type="people" data={data} defaults={{ name: "Nourin" }} buttonLabel="Add Nourin" variant="default" />} />
      </Page>
    );
  }
  return <Tracker data={data} person={person} />;
}

function Tracker({ data, person }: { data: Workspace; person: Person }) {
  const tasks = data.tasks.filter(({ person_id }) => person_id === person.id);
  const inProgress = tasks.filter((task) => task.status !== "done" && task.kind === "current");
  const upNext = tasks.filter((task) => task.status !== "done" && task.kind !== "current");
  const completed = tasks.filter((task) => task.status === "done")
    .sort((a, b) => Date.parse(b.completed_at ?? b.assigned_date) - Date.parse(a.completed_at ?? a.assigned_date));
  const questions = data.questions.filter(({ person_id }) => person_id === person.id);
  const openQuestions = questions.filter(({ status }) => status === "open").length;
  const conversations = data.conversations.filter(({ person_id }) => person_id === person.id);
  const last = conversations[0];
  const defaults = { person: person.name };

  return (
    <Page>
      <PageHeader
        leading={<Avatar name={person.name} size="xl" />}
        title={person.name}
        subtitle={person.role ?? "Training tracker"}
        actions={<EntryEditor type="tasks" data={data} defaults={defaults} buttonLabel="Add task" variant="default" />}
        meta={<Meta items={[
          last ? `Last reported ${relativeTime(last.date)}` : "No reports yet",
          person.notes,
        ]} />}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Completed" value={completed.length} tone="success" icon={CheckCircle2} />
        <Stat label="In progress" value={inProgress.length} tone="warning" icon={Loader} />
        <Stat label="Up next" value={upNext.length + ideaLines(person.training_ideas).length} tone="info" icon={Rocket} hint="Tasks and ideas" />
        <Stat label="Open questions" value={openQuestions} tone="accent" icon={CircleHelp} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="In progress" icon={Loader} description="What she is working on right now."
          action={<EntryEditor type="tasks" data={data} defaults={defaults} />}>
          {inProgress.length ? (
            <ul className="space-y-3">{inProgress.map((task) => <ProgressCard key={task.id} task={task} data={data} />)}</ul>
          ) : <EmptyState compact icon={Loader} title="Nothing in progress" message="Assign one of the ideas on the right or add a new task."
            action={<EntryEditor type="tasks" data={data} defaults={defaults} variant="default" />} />}
        </Panel>
        <UpNext data={data} person={person} tasks={upNext} />
      </div>

      <Completed data={data} tasks={completed} person={person} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Questions to ask Nourin" icon={CircleHelp} description="Tick a question to write down her answer."
          action={<EntryEditor type="questions" data={data} defaults={defaults} buttonLabel="Add question" />}>
          <QuestionList data={data} questions={questions} emptyTitle="No questions yet"
            emptyMessage="Write down what you want to ask her next time you talk."
            action={<EntryEditor type="questions" data={data} defaults={defaults} buttonLabel="Add question" variant="default" />} />
        </Panel>
        <Panel title="Shared by Nourin" icon={FileText} action={<EntryEditor type="documents" data={data} defaults={{ shared_by: person.name }} />}>
          {data.documents.some(({ shared_by }) => shared_by === person.id) ? (
            <ul className="space-y-3">
              {data.documents.filter(({ shared_by }) => shared_by === person.id).map((doc) => (
                <li key={doc.id} className="space-y-1">
                  <LinkChip url={doc.url} title={doc.title} />
                  <p className={type.caption}><Meta items={[formatDate(doc.date, "time"), doc.note]} /></p>
                </li>
              ))}
            </ul>
          ) : <EmptyState compact icon={FileText} title="No documents yet" message="Links she shares with you will be collected here."
            action={<EntryEditor type="documents" data={data} defaults={{ shared_by: person.name }} />} />}
        </Panel>
      </div>

      <SkillsBoard data={data} person={person} />
      <WeekView data={data} person={person} />
    </Page>
  );
}

/* ------------------------------ Tasks ------------------------------------ */

function ProjectChip({ data, id }: { data: Workspace; id: string | null }) {
  const name = data.projects.find((project) => project.id === id)?.name;
  return name ? <Chip tone="neutral">{name}</Chip> : null;
}

function ProgressCard({ task, data }: { task: Task; data: Workspace }) {
  const move = useOntikMutation((status: string) => ontikApi.patchTask(task.id, { status }), {
    success: "Task updated",
  });
  const late = isOverdue(task);
  return (
    <li className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-medium leading-5">{task.title}</p>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={task.status} />
            <ProjectChip data={data} id={task.project_id} />
            {task.due_date && <Chip tone={late ? "danger" : "neutral"}>{late ? "Overdue · " : "Due "}{formatDate(task.due_date)}</Chip>}
          </div>
        </div>
        <EntryEditor type="tasks" data={data} entry={task} iconOnly />
      </div>
      {task.note && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{task.note}</p>}
      <div className="flex flex-wrap gap-2">
        {task.status === "open" && <Button type="button" size="sm" variant="outline" disabled={move.isPending} onClick={() => move.mutate("doing")}>Start</Button>}
        <Button type="button" size="sm" disabled={move.isPending} onClick={() => move.mutate("done")}><CheckCircle2 />Mark done</Button>
      </div>
    </li>
  );
}

function Completed({ data, tasks, person }: { data: Workspace; tasks: Task[]; person: Person }) {
  const [all, setAll] = useState(false);
  const shown = all ? tasks : tasks.slice(0, 8);
  return (
    <Panel title="Completed" icon={CheckCircle2} description="What she has finished, newest first."
      action={<EntryEditor type="tasks" data={data} defaults={{ person: person.name, status: "done" }} />}>
      {tasks.length ? (
        <>
          <ul className="divide-y">
            {shown.map((task) => (
              <li key={task.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium">{task.title}</p>
                  {task.note && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{task.note}</p>}
                  <div className="flex flex-wrap items-center gap-2"><StatusBadge value="done" /><ProjectChip data={data} id={task.project_id} /></div>
                </div>
                <p className={cn(type.caption, "text-right")}>
                  {task.completed_at ? <>{formatDate(task.completed_at, "time")}<br />{relativeTime(task.completed_at)}</> : <>Assigned {formatDate(task.assigned_date)}</>}
                </p>
              </li>
            ))}
          </ul>
          {tasks.length > 8 && (
            <Button type="button" variant="ghost" size="sm" className="mt-3" aria-expanded={all} onClick={() => setAll((value) => !value)}>
              {all ? "Show fewer" : `Show all ${tasks.length}`}
            </Button>
          )}
        </>
      ) : <EmptyState compact icon={CheckCircle2} title="Nothing completed yet" message="Finished tasks and what she did will be listed here." />}
    </Panel>
  );
}

/* ------------------------------ Up next + ideas -------------------------- */

function UpNext({ data, person, tasks }: { data: Workspace; person: Person; tasks: Task[] }) {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const ideas = ideaLines(person.training_ideas);
  const rawLines = (person.training_ideas ?? "").split(/\r?\n/);
  const assignTask = useOntikMutation((id: string) => ontikApi.patchTask(id, { kind: "current", status: "open" }), { success: "Task assigned" });
  const assignIdea = useOntikMutation(async (idea: { index: number; text: string }) => {
    await ontikApi.saveEntry("tasks", {
      person: person.name, title: idea.text, status: "open", kind: "current",
      assigned_date: todayKey(), project: null, due_date: null, note: null,
    });
    await ontikApi.saveIdeas(rawLines.filter((_, at) => at !== idea.index).join("\n"));
  }, { success: "Task assigned" });
  const addIdea = useOntikMutation((text: string) => ontikApi.saveIdeas([(person.training_ideas ?? "").trimEnd(), `- ${text}`].filter(Boolean).join("\n")), {
    success: "Idea added", onSuccess: () => setDraft(""),
  });
  const busy = assignTask.isPending || assignIdea.isPending;

  return (
    <Panel title="Up next / suggested" icon={Lightbulb} description="Ideas for her next task, one click from assigned."
      action={<Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>Edit ideas</Button>}>
      <div className="space-y-3">
        {tasks.map((task) => (
          <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ont-info-bd)] bg-[var(--ont-info-bg)] p-3 text-[var(--ont-info-fg)]">
            <div className="min-w-0">
              <p className="text-sm font-medium">{task.title}</p>
              <p className="text-xs"><Meta items={[label(task.kind), data.projects.find(({ id }) => id === task.project_id)?.name]} /></p>
            </div>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => assignTask.mutate(task.id)}>Assign</Button>
          </div>
        ))}
        {ideas.map((idea) => (
          <div key={`${idea.index}-${idea.text}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3">
            <p className="min-w-0 flex-1 text-sm"><Lightbulb className="mr-2 inline size-4 text-[var(--ont-warning-fg)]" aria-hidden="true" />{idea.text}</p>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => assignIdea.mutate(idea)}>Assign</Button>
          </div>
        ))}
        {!tasks.length && !ideas.length && (
          <EmptyState compact icon={Lightbulb} title="No ideas yet" message="Jot down what she could try next. You can assign any idea as a task with one click." />
        )}
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) addIdea.mutate(draft.trim()); }}>
          <Input aria-label="Add an idea" placeholder="Add an idea for her next task" value={draft} maxLength={200}
            onChange={(event) => setDraft(event.target.value)} className="h-9" />
          <Button type="submit" size="lg" variant="outline" disabled={!draft.trim() || addIdea.isPending}><Plus />Add idea</Button>
        </form>
      </div>
      {editing && <IdeasDrawer ideas={person.training_ideas ?? ""} onClose={() => setEditing(false)} />}
    </Panel>
  );
}

function IdeasDrawer({ ideas, onClose }: { ideas: string; onClose: () => void }) {
  const [value, setValue] = useState(ideas);
  const save = useOntikMutation(() => ontikApi.saveIdeas(value), { success: "Ideas saved", silentError: true, onSuccess: onClose });
  return (
    <Drawer open onOpenChange={(next) => { if (!next) onClose(); }} title="Edit ideas" description="One idea per line."
      onSubmit={() => save.mutate()} pending={save.isPending} error={save.error}>
      <TextArea label="Ideas for next task" value={value} onChange={(next) => setValue(next.slice(0, 4000))} rows={10} hint="Up to 4000 characters." />
    </Drawer>
  );
}

/* ------------------------------ Skills board ----------------------------- */

const columnTone = { assigned: "neutral", learning: "warning", shown: "info", done: "success" } as const;

function SkillCard({ skill, person, data }: { skill: Skill; person: Person; data: Workspace }) {
  const move = useOntikMutation((status: string) => ontikApi.saveEntry("skills", {
    person: person.name, skill: skill.skill, status, date: todayKey(), note: skill.note,
  }, skill.id), { success: "Skill moved" });
  return (
    <li className="space-y-2 rounded-lg border bg-card p-3 shadow-[var(--ont-shadow)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-5">{skill.skill}</p>
        <EntryEditor type="skills" data={data} entry={skill} iconOnly />
      </div>
      {skill.note && <p className="text-xs text-muted-foreground">{skill.note}</p>}
      <p className={type.caption}>{formatDate(skill.date)}</p>
      <select aria-label={`Move ${skill.skill}`} className={cn(selectClass, "h-8")} value={skill.status} disabled={move.isPending}
        onChange={(event) => move.mutate(event.target.value)}>
        {skillStatuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
      </select>
    </li>
  );
}

function SkillsBoard({ data, person }: { data: Workspace; person: Person }) {
  const skills = data.skills.filter(({ person_id }) => person_id === person.id);
  const add = <EntryEditor type="skills" data={data} defaults={{ person: person.name }} />;
  return (
    <Panel title="Skills board" icon={Sparkles} description="Assigned, learning, shown to you, done." action={add}>
      {skills.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {skillStatuses.map((status) => {
            const items = skills.filter((skill) => skill.status === status);
            return (
              <div key={status} className="space-y-3 rounded-xl bg-muted/30 p-3">
                <h3 className="flex items-center justify-between gap-2">
                  <StatusBadge value={status} tone={columnTone[status]} />
                  <span className={cn(type.caption, type.num)}>{items.length}</span>
                </h3>
                {items.length ? <ul className="space-y-2">{items.map((skill) => <SkillCard key={skill.id} skill={skill} person={person} data={data} />)}</ul>
                  : <p className="rounded-lg border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">Nothing here</p>}
              </div>
            );
          })}
        </div>
      ) : <EmptyState compact icon={Sparkles} title="No skills on the board" message="Add a skill she should learn, then move it across as she progresses." action={add} />}
    </Panel>
  );
}

/* ------------------------------ Weekly view ------------------------------ */

function WeekView({ data, person }: { data: Workspace; person: Person }) {
  const [now] = useState(() => Date.now());
  const days = Array.from({ length: 7 }, (_, i) => dayKey(new Date(now - (6 - i) * DAY).toISOString()));
  const mine = data.conversations.filter(({ person_id }) => person_id === person.id);
  const today = days[days.length - 1];
  return (
    <Panel title="This week" icon={CalendarDays} description="What she reported each day."
      action={<EntryEditor type="conversations" data={data} defaults={{ person: person.name }} buttonLabel="Log report" />}>
      <ol className="divide-y">
        {days.map((day) => {
          const reports = mine.filter(({ date }) => dayKey(date) === day);
          return (
            <li key={day} className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr]">
              <div className="flex items-center gap-2 text-sm font-medium">
                {formatDay(day)}
                {day === today && <Chip tone="accent">Today</Chip>}
                {reports.length > 0 && <span className={cn(type.caption, type.num)}>({reports.length})</span>}
              </div>
              {reports.length ? (
                <div className="space-y-2">
                  {reports.map((report) => (
                    <div key={report.id} className="space-y-1 text-sm">
                      <p className="whitespace-pre-wrap">{report.summary}</p>
                      {report.next_step && <p className="text-muted-foreground"><span className="font-medium text-foreground">Next: </span>{report.next_step}</p>}
                      {report.open_question && <p className="text-[var(--ont-warning-fg)]"><span className="font-medium">Question: </span>{report.open_question}</p>}
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-muted-foreground">No report</p>}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

