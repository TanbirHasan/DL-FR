import type { ProcessFramework } from "./qa-process";

export const ontikNav = [
  { href: "/ontik", label: "Today" },
  { href: "/ontik/people", label: "People" },
  { href: "/ontik/nourin", label: "Nourin" },
  { href: "/ontik/projects", label: "Projects" },
  { href: "/ontik/qa-process-flow", label: "QA Process Flow" },
  { href: "/ontik/timeline", label: "Timeline" },
] as const;

type Entry = { id: string };
export type TaskKind = "current" | "next" | "suggested";
export type Person = Entry & {
  name: string; role: string | null; channel: string | null; notes: string | null; training_ideas: string | null;
};
export type ProjectUser = { name: string; description?: string | null; platform?: string | null };
export type ScopeModule = { module: string; items: string[] };
export type ScopeItem = string | ScopeModule;
export type StackRow = { area: string; tools: string };
export type TimelineRow = { label: string; detail?: string | null };
export type ProjectQuestion = { question: string; owner?: string | null; status: "open" | "answered" };
export type KeyFact = { label: string; value: string };
export type Project = Entry & {
  name: string; pm_name: string | null; status: string | null; jira_key: string | null;
  qa_hours: number | null; summary: string | null; updated_at: string;
  tagline: string | null; purpose: string | null; client_name: string | null;
  stage: string | null; priority: string | null;
  users_json: ProjectUser[] | null; scope_in_json: ScopeItem[] | null; scope_out_json: string[] | null;
  tech_stack_json: StackRow[] | null; timeline_json: TimelineRow[] | null; risks_json: string[] | null;
  open_questions_json: ProjectQuestion[] | null; key_facts_json: KeyFact[] | null;
};
export type Question = Entry & {
  owner_user_id: string; person_id: string | null; project_id: string | null; question: string;
  status: "open" | "answered"; answer: string | null; answered_at: string | null; created_at: string;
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
  kind: TaskKind; completed_at: string | null;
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
  questions: Question;
};
export type EntryType = keyof Entries;
export type Workspace = { [K in EntryType]: Entries[K][] } & {
  process: ProcessFramework | null;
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

export const stages = ["Pre-sales", "Discovery", "Active", "On hold", "Done"] as const;
export const priorities = ["low", "medium", "high"] as const;

/** Safe read of a JSON list column: anything that is not an array is an empty list. */
export function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export type LinkKind = "drive" | "doc" | "sheet" | "slides" | "jira" | "video" | "site";
export const linkKindLabel: Record<LinkKind, string> = {
  drive: "Drive", doc: "Docs", sheet: "Sheets", slides: "Slides", jira: "Jira", video: "Video", site: "Sites",
};

export function linkKind(url: string): LinkKind {
  let host = "";
  let path = "";
  try {
    const parsed = new URL(url);
    host = parsed.hostname.toLowerCase();
    path = parsed.pathname.toLowerCase();
  } catch {
    return "site";
  }
  if (host.includes("atlassian.net") || host.includes("jira")) return "jira";
  if (/(youtube\.com|youtu\.be|loom\.com|vimeo\.com|meet\.google\.com|zoom\.us)/.test(host)) return "video";
  if (host === "docs.google.com") {
    if (path.startsWith("/spreadsheets")) return "sheet";
    if (path.startsWith("/presentation")) return "slides";
    return "doc";
  }
  if (host === "drive.google.com") return "drive";
  if (/(notion\.so|confluence|dropbox\.com|onedrive|sharepoint)/.test(host)) return "doc";
  return "site";
}

/** Host only: a link is shown by its address, never with anything that follows `?`. */
export function linkHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export type BriefBlock = { title: string; body: string; tone: "success" | "info" | "warning" | "neutral" };

/** Splits a markdown brief on its headings into separate blocks. */
export function parseBrief(markdown: string): BriefBlock[] {
  const blocks: { title: string; lines: string[] }[] = [];
  let current: { title: string; lines: string[] } | null = null;
  const heading = /^\s*(?:#{1,6}\s+(.+?)|\*\*(.+?)\*\*:?|([A-Za-z][A-Za-z &/-]{2,40}):)\s*$/;
  for (const line of markdown.split(/\r?\n/)) {
    const match = heading.exec(line);
    if (match) {
      current = { title: (match[1] ?? match[2] ?? match[3]).replace(/[*_`]/g, "").trim(), lines: [] };
      blocks.push(current);
    } else if (current) current.lines.push(line);
    else if (line.trim()) {
      current = { title: "Summary", lines: [line] };
      blocks.push(current);
    }
  }
  return blocks
    .map(({ title, lines }) => ({ title, body: lines.join("\n").trim() }))
    .filter(({ body }) => body)
    .map(({ title, body }) => {
      const lower = title.toLowerCase();
      const tone: BriefBlock["tone"] = /done|completed|finished/.test(lower) ? "success"
        : /open|pending|blocked|attention|question/.test(lower) ? "warning"
        : /team|project|now|progress/.test(lower) ? "info" : "neutral";
      return { title, body, tone };
    });
}

export function relativeTime(date: string, now = Date.now()) {
  const diff = Date.parse(date) - now;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000],
  ];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (abs >= size) return formatter.format(Math.round(diff / size), unit);
  }
  return "just now";
}

/** Calendar day key in the Ontik time zone, e.g. 2026-11-29. */
export function dayKey(date: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ontikTimeZone }).format(new Date(date));
}

export function formatDay(key: string) {
  return new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${key}T00:00:00Z`));
}

export function isOverdue(task: { due_date: string | null; status: string }) {
  return task.status !== "done" && !!task.due_date && task.due_date.slice(0, 10) < dayKey(new Date().toISOString());
}
