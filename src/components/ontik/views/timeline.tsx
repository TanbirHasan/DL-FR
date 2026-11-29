"use client";

import { useMemo, useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dayKey, formatDay } from "@/lib/ontik";
import type { Workspace } from "@/lib/ontik";
import { Card, EmptyState, Page, PageHeader } from "../ds";
import { EntryEditor, selectClass } from "../forms";
import { ActivityRow, activityMeta, buildActivity } from "./activity";
import type { ActivityType } from "./activity";

const addable: ActivityType[] = ["conversations", "documents", "tasks", "skills", "jira_tickets", "digests", "questions"];
const PAGE = 40;

export function Timeline({ data }: { data: Workspace }) {
  const [person, setPerson] = useState("");
  const [project, setProject] = useState("");
  const [type, setType] = useState<"" | ActivityType>("");
  const [addType, setAddType] = useState<ActivityType>("conversations");
  const [limit, setLimit] = useState(PAGE);

  const all = useMemo(() => buildActivity(data), [data]);
  const filtered = useMemo(
    () => all.filter((item) => (!person || item.person === person) && (!project || item.project === project) && (!type || item.type === type)),
    [all, person, project, type],
  );
  const visible = filtered.slice(0, limit);
  const days = useMemo(() => {
    const groups = new Map<string, typeof visible>();
    for (const item of visible) {
      const key = dayKey(item.date);
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups];
  }, [visible]);
  const filtering = !!(person || project || type);
  const personName = data.people.find(({ id }) => id === person)?.name ?? "";
  const projectName = data.projects.find(({ id }) => id === project)?.name ?? "";

  return (
    <Page>
      <PageHeader title="Timeline" subtitle="Everything that happened, day by day."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid gap-1">
              <label htmlFor="add-type" className="text-xs font-medium text-muted-foreground">New entry</label>
              <select id="add-type" className={`${selectClass} w-40`} value={addType} onChange={(event) => setAddType(event.target.value as ActivityType)}>
                {addable.map((value) => <option key={value} value={value}>{activityMeta[value].label}</option>)}
              </select>
            </div>
            <EntryEditor key={addType} type={addType as "conversations"} data={data} variant="default" buttonLabel="Add"
              defaults={{ person: personName, shared_by: personName, project: projectName }} />
          </div>
        } />

      <div className="flex flex-wrap items-end gap-3" role="group" aria-label="Filters">
        <Filter id="tl-person" title="Person" value={person} onChange={setPerson} options={data.people.map(({ id, name }) => ({ value: id, label: name }))} />
        <Filter id="tl-project" title="Project" value={project} onChange={setProject} options={data.projects.map(({ id, name }) => ({ value: id, label: name }))} />
        <Filter id="tl-type" title="Type" value={type} onChange={(value) => setType(value as "" | ActivityType)}
          options={(Object.keys(activityMeta) as ActivityType[]).map((value) => ({ value, label: activityMeta[value].label }))} />
        {filtering && <Button variant="ghost" size="lg" onClick={() => { setPerson(""); setProject(""); setType(""); }}>Clear filters</Button>}
        <p className="ml-auto self-center text-sm text-muted-foreground tabular-nums" aria-live="polite">{filtered.length} {filtered.length === 1 ? "entry" : "entries"}</p>
      </div>

      {days.length === 0 ? (
        <EmptyState icon={History} title={filtering ? "Nothing matches these filters" : "No activity yet"}
          message={filtering ? "Try removing a filter to see more." : "Log a conversation or add a task to start the timeline."}
          action={filtering ? undefined : <EntryEditor type="conversations" data={data} variant="default" buttonLabel="Log conversation" />} />
      ) : (
        <div className="space-y-6">
          {days.map(([key, items]) => (
            <section key={key} aria-labelledby={`day-${key}`}>
              <h2 id={`day-${key}`} className="sticky top-14 z-[1] -mx-1 mb-3 bg-background/90 px-1 py-1.5 text-sm font-semibold backdrop-blur">
                {formatDay(key)} <span className="ml-1 font-normal text-muted-foreground tabular-nums">· {items.length}</span>
              </h2>
              <Card as="div" className="p-4 sm:p-5">
                <ul>
                  {items.map((item, index) => (
                    <ActivityRow key={item.key} item={item} data={data} editable last={index === items.length - 1} />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
          {filtered.length > visible.length && (
            <div className="flex justify-center">
              <Button variant="outline" size="lg" onClick={() => setLimit((value) => value + PAGE)}>Show more ({filtered.length - visible.length} left)</Button>
            </div>
          )}
        </div>
      )}
    </Page>
  );
}

function Filter({ id, title, value, onChange, options }: {
  id: string; title: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{title}</label>
      <select id={id} className={`${selectClass} sm:w-44`} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}
