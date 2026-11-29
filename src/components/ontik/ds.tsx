"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import {
  ArrowLeft, ChevronDown, ExternalLink, FileText, FolderOpen, Globe, Inbox, Presentation, Table2, Ticket, Video,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { initials, label, linkHost, linkKind } from "@/lib/ontik";
import type { LinkKind } from "@/lib/ontik";

/* ---------------------------------------------------------------------------
 * Tones: one accent plus semantic colours, all driven by --ont-* tokens
 * (light and dark values live in globals.css; text/background pairs are AA).
 * ------------------------------------------------------------------------- */

export type Tone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

export const toneClass: Record<Tone, string> = {
  accent: "border-[var(--ont-accent-bd)] bg-[var(--ont-accent-bg)] text-[var(--ont-accent-fg)]",
  success: "border-[var(--ont-success-bd)] bg-[var(--ont-success-bg)] text-[var(--ont-success-fg)]",
  warning: "border-[var(--ont-warning-bd)] bg-[var(--ont-warning-bg)] text-[var(--ont-warning-fg)]",
  danger: "border-[var(--ont-danger-bd)] bg-[var(--ont-danger-bg)] text-[var(--ont-danger-fg)]",
  info: "border-[var(--ont-info-bd)] bg-[var(--ont-info-bg)] text-[var(--ont-info-fg)]",
  neutral: "border-[var(--ont-neutral-bd)] bg-[var(--ont-neutral-bg)] text-[var(--ont-neutral-fg)]",
};
const toneText: Record<Tone, string> = {
  accent: "text-[var(--ont-accent-fg)]", success: "text-[var(--ont-success-fg)]",
  warning: "text-[var(--ont-warning-fg)]", danger: "text-[var(--ont-danger-fg)]",
  info: "text-[var(--ont-info-fg)]", neutral: "text-muted-foreground",
};
const toneDot: Record<Tone, string> = {
  accent: "bg-[var(--ont-accent-fg)]", success: "bg-[var(--ont-success-fg)]", warning: "bg-[var(--ont-warning-fg)]",
  danger: "bg-[var(--ont-danger-fg)]", info: "bg-[var(--ont-info-fg)]", neutral: "bg-muted-foreground",
};

/* ----------------------------- Typography -------------------------------- */

export const type = {
  title: "text-2xl font-semibold tracking-tight sm:text-3xl",
  section: "text-base font-semibold tracking-tight",
  label: "text-xs font-medium text-muted-foreground",
  body: "text-sm leading-6",
  caption: "text-xs text-muted-foreground",
  num: "tabular-nums",
} as const;

/* ------------------------------ Layout ----------------------------------- */

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-w-0 flex-col gap-8", className)}>{children}</div>;
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link href={to} className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
      <ArrowLeft className="size-4" aria-hidden="true" />{children}
    </Link>
  );
}

export function PageHeader({ title, subtitle, actions, back, leading, meta }: {
  title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: { to: string; label: string };
  leading?: ReactNode; meta?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      {back && <BackLink to={back.to}>{back.label}</BackLink>}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-start gap-4">
          {leading}
          <div className="min-w-0 space-y-1">
            <h1 className={cn(type.title, "break-words")}>{title}</h1>
            {subtitle && <p className="max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">{meta}</div>}
    </header>
  );
}

export function Card({ children, className, as: Tag = "section", interactive, ...rest }: {
  children: ReactNode; className?: string; as?: "section" | "div" | "article" | "li"; interactive?: boolean;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      {...rest}
      className={cn(
        "min-w-0 rounded-xl border bg-card p-5 text-card-foreground shadow-[var(--ont-shadow)]",
        interactive && "transition-colors hover:border-foreground/25 hover:bg-muted/30",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function SectionHeader({ title, description, action, icon: Icon, level = 2 }: {
  title: ReactNode; description?: ReactNode; action?: ReactNode; icon?: ComponentType<{ className?: string }>; level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
        <div className="min-w-0">
          <Heading className={cn(type.section, "break-words")}>{title}</Heading>
          {description && <p className={cn(type.caption, "mt-0.5")}>{description}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/** Card with a header; the usual building block of every page. */
export function Panel({ title, description, action, icon, children, className }: {
  title: ReactNode; description?: ReactNode; action?: ReactNode; icon?: ComponentType<{ className?: string }>;
  children: ReactNode; className?: string;
}) {
  return (
    <Card className={className}>
      <SectionHeader title={title} description={description} action={action} icon={icon} />
      {children}
    </Card>
  );
}

/* ------------------------------ Badges ----------------------------------- */

const statusMap: Record<string, { tone: Tone; text?: string }> = {
  open: { tone: "info", text: "Open" },
  doing: { tone: "warning", text: "Doing" },
  done: { tone: "success", text: "Done" },
  answered: { tone: "success", text: "Answered" },
  assigned: { tone: "neutral", text: "Assigned" },
  learning: { tone: "warning", text: "Learning" },
  shown: { tone: "info", text: "Shown" },
  "pre-sales": { tone: "neutral" },
  discovery: { tone: "info" },
  active: { tone: "success" },
  "on hold": { tone: "warning" },
  low: { tone: "neutral", text: "Low" },
  medium: { tone: "warning", text: "Medium" },
  high: { tone: "danger", text: "High" },
};

export function StatusBadge({ value, kind, tone, className }: {
  value: string; kind?: "priority"; tone?: Tone; className?: string;
}) {
  const entry = statusMap[value.toLowerCase()];
  const resolved = tone ?? entry?.tone ?? "neutral";
  const text = entry?.text ?? label(value);
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", toneClass[resolved], className)}>
      <span className={cn("size-1.5 shrink-0 rounded-full", toneDot[resolved])} aria-hidden="true" />
      <span className="truncate">{kind === "priority" ? `${text} priority` : text}</span>
    </span>
  );
}

export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium", toneClass[tone], className)}>
      {children}
    </span>
  );
}

/* ------------------------------ Avatar ----------------------------------- */

const avatarTones: Tone[] = ["accent", "info", "warning", "success", "danger"];

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const sizes = { sm: "size-7 text-[0.65rem]", md: "size-9 text-xs", lg: "size-11 text-sm", xl: "size-14 text-base" };
  return (
    <span
      role="img"
      aria-label={name}
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full border font-semibold", sizes[size], toneClass[avatarTones[hash % avatarTones.length]], className)}
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------ Stat tile -------------------------------- */

export function Stat({ label: name, value, hint, tone = "neutral", icon: Icon, href }: {
  label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: ComponentType<{ className?: string }>; href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className={type.label}>{name}</p>
        {Icon && (
          <span className={cn("inline-flex size-7 items-center justify-center rounded-lg border", toneClass[tone])}>
            <Icon className="size-3.5" />
          </span>
        )}
      </div>
      <p className={cn("mt-2 text-3xl font-semibold tracking-tight", type.num)}>{value}</p>
      {hint && <p className={cn(type.caption, "mt-1")}>{hint}</p>}
    </>
  );
  const cls = "block rounded-xl border bg-card p-4 shadow-[var(--ont-shadow)]";
  return href ? (
    <Link href={href} className={cn(cls, "outline-none transition-colors hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring")}>{body}</Link>
  ) : <div className={cls}>{body}</div>;
}

/* ------------------------------ Timeline item ---------------------------- */

export function TimelineItem({ title, meta, icon: Icon, tone = "neutral", children, last, action }: {
  title: ReactNode; meta?: ReactNode; icon?: ComponentType<{ className?: string }>; tone?: Tone;
  children?: ReactNode; last?: boolean; action?: ReactNode;
}) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-border" aria-hidden="true" />}
      <span className={cn("relative z-[1] mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border", toneClass[tone])}>
        {Icon ? <Icon className="size-3.5" /> : <span className={cn("size-1.5 rounded-full", toneDot[tone])} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-6">{title}</p>
            {meta && <p className={type.caption}>{meta}</p>}
          </div>
          {action}
        </div>
        {children && <div className="mt-1.5 space-y-1.5 text-sm">{children}</div>}
      </div>
    </li>
  );
}

/* ------------------------------ Checklist -------------------------------- */

export function ChecklistItem({ checked, onChange, children, disabled, description, action }: {
  checked: boolean; onChange?: (checked: boolean) => void; children: ReactNode; disabled?: boolean;
  description?: ReactNode; action?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 rounded-lg px-1 py-2">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(value) => onChange?.(value === true)} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className={cn("block cursor-pointer text-sm leading-5", checked && "text-muted-foreground line-through")}>{children}</label>
        {description && <div className="mt-1 text-sm text-muted-foreground">{description}</div>}
      </div>
      {action}
    </div>
  );
}

/* ------------------------------ Link chip -------------------------------- */

const linkIcons: Record<LinkKind, ComponentType<{ className?: string }>> = {
  drive: FolderOpen, doc: FileText, sheet: Table2, slides: Presentation, jira: Ticket, video: Video, site: Globe,
};
const linkTones: Record<LinkKind, Tone> = {
  drive: "info", doc: "accent", sheet: "success", slides: "warning", jira: "info", video: "danger", site: "neutral",
};

export function LinkChip({ url, title, kind: forced, className }: { url: string; title?: string; kind?: LinkKind; className?: string }) {
  const kind = forced ?? linkKind(url);
  const Icon = linkIcons[kind];
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      className={cn("group inline-flex max-w-full items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-sm outline-none transition-colors hover:border-foreground/25 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-md border", toneClass[linkTones[kind]])}>
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 text-left">
        <span className="block truncate font-medium leading-4">{title || linkHost(url)}</span>
        <span className="block truncate text-[0.7rem] leading-4 text-muted-foreground">{linkHost(url)}</span>
      </span>
      <ExternalLink className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** Inline text link that opens externally. */
export function ExternalText({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-sm text-[var(--ont-info-fg)] underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {children}<ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

/* ------------------------------ Empty / loading -------------------------- */

export function EmptyState({ title, message, action, icon: Icon = Inbox, compact }: {
  title: string; message?: ReactNode; action?: ReactNode; icon?: ComponentType<{ className?: string }>; compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border border-dashed px-4 text-center", compact ? "gap-2 py-6" : "gap-3 py-10")}>
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        {message && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{message}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-5">
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }, (_, index) => <Skeleton key={index} className={cn("h-3", index % 2 ? "w-2/3" : "w-full")} />)}
    </div>
  );
}

export function PageSkeleton({ stats = 0, cards = 3 }: { stats?: number; cards?: number }) {
  return (
    <div className="space-y-8" role="status" aria-busy="true" aria-label="Loading">
      <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-72 max-w-full" /></div>
      {stats > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: stats }, (_, index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: cards }, (_, index) => <CardSkeleton key={index} />)}</div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/* ------------------------------ Disclosure ------------------------------- */

export function Disclosure({ title, summary, defaultOpen = false, children, className }: {
  title: ReactNode; summary?: ReactNode; defaultOpen?: boolean; children: ReactNode; className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={cn("rounded-lg border bg-card", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 truncate">{title}</span>
        <span className="flex shrink-0 items-center gap-2 text-xs font-normal text-muted-foreground">
          {summary}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </span>
      </button>
      {open && <div id={id} className="border-t px-3 py-3 text-sm">{children}</div>}
    </div>
  );
}

/* ------------------------------ Text helpers ----------------------------- */

export function Meta({ items }: { items: (ReactNode | null | undefined | false)[] }) {
  const shown = items.filter(Boolean);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
      {shown.map((item, index) => (
        <span key={index} className="inline-flex items-center gap-2">
          {index > 0 && <span aria-hidden="true" className="text-border">•</span>}{item}
        </span>
      ))}
    </span>
  );
}

export function Prose({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("space-y-2 text-sm leading-6 [&_a]:text-[var(--ont-info-fg)] [&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_strong]:font-semibold [&_ul]:list-disc", className)}>
      <ReactMarkdown
        skipHtml
        disallowedElements={["img"]}
        components={{
          a: ({ href, children: content }) => href
            ? <a href={href} target="_blank" rel="noreferrer noopener">{content}</a> : <>{content}</>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

export function Field({ label: name, value }: { label: string; value?: ReactNode }) {
  if (value == null || value === "") return null;
  return (
    <div className="min-w-0">
      <dt className={type.label}>{name}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">{value}</dd>
    </div>
  );
}

export { toneText, toneDot };
