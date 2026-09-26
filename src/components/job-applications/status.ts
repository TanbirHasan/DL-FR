import type { JobApplicationMethod, JobApplicationStatus } from "@/lib/types";

export const STATUS_ORDER: JobApplicationStatus[] = [
  "NOT_APPLIED",
  "APPLIED",
  "ASSESSMENT",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
];

export const STATUS_LABEL: Record<JobApplicationStatus, string> = {
  NOT_APPLIED: "Not applied",
  APPLIED: "Applied",
  ASSESSMENT: "OA / Task",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
};

export const STATUS_BADGE_CLASS: Record<JobApplicationStatus, string> = {
  NOT_APPLIED:
    "border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400",
  APPLIED:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-400",
  ASSESSMENT: "border-amber-200 text-amber-700 dark:border-amber-800 dark:text-amber-400",
  INTERVIEW: "border-indigo-200 text-indigo-700 dark:border-indigo-800 dark:text-indigo-400",
  OFFER: "border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400",
  REJECTED: "border-rose-200 text-rose-700 dark:border-rose-800 dark:text-rose-400",
};

export const APPLICATION_METHOD_ORDER: JobApplicationMethod[] = ["EMAIL", "FORM"];

export const APPLICATION_METHOD_LABEL: Record<JobApplicationMethod, string> = {
  EMAIL: "Email",
  FORM: "Form",
};
