"use client";

import { useState } from "react";
import { ClipboardCopy, FileLock2, FileSpreadsheet, FileText, FolderOpen, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { extractErrorMessage } from "@/lib/api/client";
import { fileType } from "@/lib/qa-process";
import type { ProcessDocument, ProcessFramework } from "@/lib/qa-process";
import { ontikApi, useOntikMutation } from "../../data";
import { Card, Chip, EmptyState, SectionHeader } from "../../ds";
import { RowsEditor, SelectInput, TextArea, TextInput } from "../../forms";

function FileIcon({ doc, className }: { doc: ProcessDocument; className?: string }) {
  const Icon = doc.restricted ? FileLock2 : doc.kind.includes("xlsx") ? FileSpreadsheet : FileText;
  return <Icon aria-hidden="true" className={className ?? "size-4 shrink-0"} />;
}

export function TemplateChip({ doc, onOpen }: { doc: ProcessDocument; onOpen: (file: string) => void }) {
  return <button type="button" onClick={() => onOpen(doc.file)}
    className="inline-flex max-w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm font-medium text-primary outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
    <FileIcon doc={doc} /><span className="min-w-0 break-words">{doc.file}</span>
  </button>;
}

export function StepLink({ id, onJump }: { id: string; onJump: (id: string) => void }) {
  return <button type="button" onClick={() => onJump(id)}
    className="rounded-full border border-primary/20 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary tabular-nums outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring">
    {id}
  </button>;
}

function StepRefs({ refs, onJump }: { refs: string[]; onJump: (id: string) => void }) {
  if (refs.includes("ALL")) return <Chip tone="info">All QA steps</Chip>;
  return refs.length ? <div className="flex flex-wrap gap-1.5">
    {[...new Set(refs)].map((id) => <StepLink key={id} id={id} onJump={onJump} />)}
  </div> : <p className="text-xs text-muted-foreground">No step references</p>;
}

export function DocumentCatalog({ framework, onOpen, onJump }: {
  framework: ProcessFramework; onOpen: (file: string) => void; onJump: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("");
  const [kind, setKind] = useState("");
  const [step, setStep] = useState("");
  const folders = [...new Set(framework.documents.map((doc) => doc.folder_path))].sort();
  const types = [...new Set(framework.documents.map((doc) => doc.kind))].sort();
  const query = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const documents = framework.documents.filter((doc) => {
    const catalogText = [doc.file, doc.folder_path, doc.purpose, doc.based_on, ...doc.refs].join(" ").toLowerCase();
    return (!folder || doc.folder_path === folder) && (!kind || doc.kind === kind)
      && (!step || doc.refs.includes(step) || doc.refs.includes("ALL"))
      && query.every((term) => catalogText.includes(term));
  });
  function clear() {
    setSearch("");
    setFolder("");
    setKind("");
    setStep("");
  }

  return (
    <div className="space-y-4">
      <SectionHeader title="Template library" description={`${documents.length} of ${framework.documents.length} templates`} icon={Search} />
      <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextInput label="Search templates" value={search} onChange={setSearch} placeholder="File, purpose, or QA-22" />
        <SelectInput label="Folder" value={folder} onChange={setFolder} emptyLabel="All folders"
          options={folders.map((path) => ({ value: path, label: path }))} />
        <SelectInput label="File type" value={kind} onChange={setKind} emptyLabel="All file types"
          options={types.map((value) => ({ value, label: fileType(value) }))} />
        <SelectInput label="QA step" value={step} onChange={setStep} emptyLabel="All QA steps"
          options={framework.steps.map(({ id, phase }) => ({ value: id, label: `${id} · ${phase}` }))} />
      </Card>
      {documents.length ? (
        <ul aria-label="Templates" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <li key={doc.file} className="min-w-0">
              <Card as="div" className="flex h-full flex-col gap-3 p-4">
                <h3><TemplateChip doc={doc} onOpen={onOpen} /></h3>
                <div className="flex flex-wrap gap-1.5">
                  <Chip tone="info">{fileType(doc.kind)}</Chip>
                  {doc.restricted && <Chip tone="warning">Restricted</Chip>}
                </div>
                <p className="flex gap-2 text-xs text-muted-foreground">
                  <FolderOpen className="size-4 shrink-0" aria-hidden="true" /><span className="break-words">{doc.folder_path}</span>
                </p>
                <p className="text-sm leading-5">{doc.purpose}</p>
                {!doc.restricted && <p className="text-xs text-muted-foreground">Based on {doc.based_on}</p>}
                <div className="mt-auto"><StepRefs refs={doc.refs} onJump={onJump} /></div>
              </Card>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={Search} title="No matching templates" message="Try another file name or clear the filters."
        action={<Button variant="outline" onClick={clear}>Clear filters</Button>} />}
    </div>
  );
}

export function TemplatePanel({ doc, onClose, onJump }: {
  doc: ProcessDocument; onClose: () => void; onJump: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [usage, setUsage] = useState(doc.usage.map((text) => ({ text })));
  const [note, setNote] = useState(doc.note ?? "");
  const [validation, setValidation] = useState("");
  const save = useOntikMutation(
    (data: { usage?: string[]; note: string | null }) => ontikApi.patchProcessDocument(doc.file, data),
    { success: "Template guidance saved", onSuccess: () => setEditing(false) },
  );

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(doc.folder_path);
      toast.success("Folder path copied");
    } catch {
      toast.error("Could not copy. Select the folder path and copy it.");
    }
  }

  function startEditing() {
    setNote(doc.note ?? "");
    setUsage(doc.usage.map((text) => ({ text })));
    setValidation("");
    save.reset();
    setEditing(true);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const bullets = usage.map(({ text }) => text.trim()).filter(Boolean);
    if (bullets.length < 3 || bullets.length > 5 || bullets.some((text) => text.length > 4000) || note.trim().length > 4000) {
      setValidation("Enter three to five instructions and keep each instruction and the note under 4,000 characters.");
      return;
    }
    setValidation("");
    const changed = JSON.stringify(bullets) !== JSON.stringify(doc.usage);
    save.mutate({ ...(changed && { usage: bullets }), note: note.trim() || null });
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="flex items-start gap-2 break-words text-lg"><FileIcon doc={doc} />{doc.file}</SheetTitle>
          <SheetDescription>{fileType(doc.kind)}{doc.restricted ? " · Restricted document" : " · QA process template"}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          <section className="space-y-2"><h3 className="font-semibold">Purpose</h3><p className="leading-6">{doc.purpose}</p></section>
          <section className="space-y-2">
            <h3 className="font-semibold">Folder path</h3>
            <div className="flex flex-wrap items-start gap-2 rounded-lg border bg-muted/30 p-3">
              <code className="min-w-0 flex-1 break-words text-xs">{doc.folder_path}</code>
              <Button type="button" variant="outline" size="sm" onClick={copyPath}><ClipboardCopy /> Copy path</Button>
            </div>
          </section>
          {doc.restricted ? (
            <p className="rounded-lg border bg-muted/30 p-3 leading-6">Request access from the project owner. Store secrets in the approved vault.</p>
          ) : <>
            <section className="space-y-2">
              <h3 className="font-semibold">Steps this template supports</h3>
              <StepRefs refs={doc.refs} onJump={onJump} />
              <p className="text-xs text-muted-foreground">{doc.framework_ref} · Based on {doc.based_on}</p>
            </section>
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">How to use</h3>
                {!editing && <Button variant="outline" size="sm" onClick={startEditing}><Pencil /> Edit guidance</Button>}
              </div>
              {editing ? (
                <form className="space-y-4" onSubmit={submit}>
                  <RowsEditor legend="Instructions" rows={usage} onChange={setUsage} blank={() => ({ text: "" })} addLabel="Add instruction">
                    {(row, update, index) => <TextArea label={`Instruction ${index + 1}`} value={row.text}
                      onChange={(text) => update({ text })} rows={2} />}
                  </RowsEditor>
                  <TextArea label="Template note" value={note} onChange={setNote} />
                  {(validation || save.error) && <p role="alert" className="text-sm text-destructive">{validation || extractErrorMessage(save.error)}</p>}
                  <div className="flex gap-2">
                    <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save guidance"}</Button>
                    <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setEditing(false)}>Cancel</Button>
                  </div>
                </form>
              ) : <>
                {!doc.usage_edited && <p className="text-xs text-muted-foreground">Suggested guidance. Edit it to match your team’s workflow.</p>}
                <ol className="list-decimal space-y-2 pl-5 leading-6">{doc.usage.map((bullet, index) => <li key={index}>{bullet}</li>)}</ol>
                {doc.note && <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 leading-6">{doc.note}</p>}
              </>}
            </section>
          </>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
