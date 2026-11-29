export const ontikNav = [
  { href: "/ontik", label: "Today" },
  { href: "/ontik/people", label: "People" },
  { href: "/ontik/nourin", label: "Nourin" },
  { href: "/ontik/projects", label: "Projects" },
  { href: "/ontik/qa-process-flow", label: "QA Process Flow" },
  { href: "/ontik/timeline", label: "Timeline" },
] as const;

type Entry = { id: string };
export type Person = Entry & {
  name: string; role: string | null; channel: string | null; notes: string | null; training_ideas: string | null;
};
export type Project = Entry & {
  name: string; pm_name: string | null; status: string | null; jira_key: string | null;
  qa_hours: number | null; summary: string | null; updated_at: string;
};
export type Conversation = Entry & {
  date: string; person_id: string; project_id: string | null; channel: string;
  summary: string; instruction: string | null; next_step: string | null; open_question: string | null;
  source_ref: string;
};
export type Document = Entry & {
  title: string; url: string; project_id: string | null; shared_by: string; date: string; note: string | null;
};
export type Task = Entry & {
  person_id: string; project_id: string | null; title: string; status: "open" | "doing" | "done";
  assigned_date: string; due_date: string | null; note: string | null;
};
export type Skill = Entry & {
  person_id: string; skill: string; status: "assigned" | "learning" | "shown" | "done";
  date: string; note: string | null;
};
export type Ticket = Entry & {
  key: string; title: string; status: string; project_id: string | null; assignee: string | null;
  updated_at: string; url: string;
};
export type Digest = Entry & { date: string; kind: "night" | "morning"; body_markdown: string };
export type Step = Entry & {
  step_no: number; title: string; owner_role: string; input_docs: string[];
  template_name: string | null; drive_folder: string | null; checklist_ids: string[]; notes: string | null;
};

export type Entries = {
  people: Person;
  projects: Project;
  conversations: Conversation;
  documents: Document;
  tasks: Task;
  skills: Skill;
  jira_tickets: Ticket;
  digests: Digest;
  process_steps: Step;
};
export type EntryType = keyof Entries;
export type Workspace = { [K in EntryType]: Entries[K][] } & {
  latestNight: { run_at: string } | null;
  latestSuccess: { run_at: string } | null;
};

export const channels = ["discord", "jira", "meeting"] as const;
export const taskStatuses = ["open", "doing", "done"] as const;
export const skillStatuses = ["assigned", "learning", "shown", "done"] as const;
export const processRoles = ["PM", "QA lead", "QA engineer"] as const;
export const ontikTimeZone = "Asia/Dhaka";

export function label(value: string) {
  if (value === "jira") return "Jira";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatDate(date: string, style: "date" | "time" = "date") {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    ...(style === "time" ? { timeStyle: "short", timeZone: ontikTimeZone } : { timeZone: "UTC" }),
  }).format(new Date(date));
}
