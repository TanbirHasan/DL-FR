export type FrameworkStep = {
  id: string;
  phase: string;
  action: string;
  deliverable: string;
  owner: string;
  docs: string[];
  note: string | null;
};
export type ProcessMilestone = { position: number; name: string; qa: string; delivery: string; steps: string[] };
export type ProcessDocument = {
  file: string; folder_path: string; kind: string; purpose: string; refs: string[];
  framework_ref: string; based_on: string; restricted: boolean; usage: string[]; usage_edited: boolean;
  note: string | null;
};
export type DriveFolder = {
  path: string; parent_path: string | null; position: number; name: string; level: number;
  when: "Core" | "In scope" | "As needed"; holds: string;
};

export const progressStatuses = {
  not_started: { label: "Not started", tone: "neutral" },
  in_progress: { label: "In progress", tone: "accent" },
  done: { label: "Done", tone: "success" },
  blocked: { label: "Blocked", tone: "danger" },
  n_a: { label: "N/A", tone: "neutral" },
} as const;

export type ProcessStatus = keyof typeof progressStatuses;
export type ProgressInput = {
  project: string; step_id: string; status: ProcessStatus;
  owner_person: string | null; note: string | null; delivery_link: string | null;
};
export type ProcessProgress = ProgressInput & {
  project_id: string; owner_person_id: string | null; updated_at: string;
};
export type ProgressMap = Map<string, ProcessProgress>;

type FlowLink = { label: string; step_id: string };
export type ProcessFramework = {
  version: string; drive_example_folder: string; phases: string[];
  steps: FrameworkStep[]; milestones: ProcessMilestone[]; documents: ProcessDocument[];
  drive_tree: DriveFolder[]; progress: ProcessProgress[];
  guide: {
    sprint_loop: FlowLink[]; gates: FlowLink[];
    roles: { name: string; aliases: string[]; responsibilities: string[] }[];
    rules: { title: string; body: string }[];
  };
};

export const ownerNames = (owner: string) => owner.split("+").map((name) => name.trim()).filter(Boolean);

export function progressStats(steps: string[], progress: ProgressMap) {
  const counts: Record<ProcessStatus, number> = { not_started: 0, in_progress: 0, done: 0, blocked: 0, n_a: 0 };
  for (const step of steps) counts[progress.get(step)?.status ?? "not_started"]++;
  const applicable = steps.length - counts.n_a;
  return { counts, applicable, percent: applicable ? Math.round(100 * counts.done / applicable) : 0 };
}

export function fileType(kind: string) {
  if (kind.includes("evidence")) return "Spreadsheet + evidence";
  if (kind === "xlsx") return "Spreadsheet";
  if (kind === "docx") return "Document";
  return kind;
}

export function indexDriveDocuments(folders: DriveFolder[], documents: ProcessDocument[]) {
  const root = folders.find(({ level }) => level === 0);
  const pathMap = new Map(folders.map((folder) => [folder.path, [] as ProcessDocument[]]));
  if (!root) return pathMap;
  for (const document of documents) {
    const parts = document.folder_path.split("/").map((segment) => segment.trim()).filter(Boolean);
    if (parts[0] !== root.name) parts.unshift(root.name);
    while (parts.length > 1 && !pathMap.has(parts.join(" / "))) parts.pop();
    pathMap.get(parts.join(" / "))?.push(document);
  }
  return pathMap;
}
