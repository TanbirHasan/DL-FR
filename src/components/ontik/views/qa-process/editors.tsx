"use client";

import { useState } from "react";
import type { Person, Project } from "@/lib/ontik";
import { progressStatuses } from "@/lib/qa-process";
import type { FrameworkStep, ProcessProgress, ProcessStatus } from "@/lib/qa-process";
import { ontikApi, useOntikMutation } from "../../data";
import { Drawer, SelectInput, TextArea, TextInput } from "../../forms";

export function ProgressEditor({ project, step, saved, people, onClose }: {
  project: Project; step: FrameworkStep; saved?: ProcessProgress; people: Person[]; onClose: () => void;
}) {
  const [status, setStatus] = useState<ProcessStatus>(saved?.status ?? "not_started");
  const [owner, setOwner] = useState(saved?.owner_person ?? "");
  const [note, setNote] = useState(saved?.note ?? "");
  const [delivery, setDelivery] = useState(saved?.delivery_link ?? "");
  const [attempted, setAttempted] = useState(false);
  const validLink = !delivery.trim() || /^https?:\/\//i.test(delivery.trim()) && URL.canParse(delivery.trim());
  const save = useOntikMutation(ontikApi.saveProcessProgress, {
    success: `${step.id} progress saved`, onSuccess: onClose,
  });
  return (
    <Drawer open onOpenChange={(open) => { if (!open) onClose(); }}
      title={`Update ${step.id} progress`} description={`${project.name} · ${step.phase}`}
      pending={save.isPending} error={save.error} submitLabel="Save progress" onSubmit={() => {
        setAttempted(true);
        if (!validLink || note.trim().length > 4000) return;
        save.mutate({
          project: project.name, step_id: step.id, status, owner_person: owner || null,
          note: note.trim() || null, delivery_link: delivery.trim() || null,
        });
      }}>
      <SelectInput label="Status" value={status}
        onChange={(value) => { if (Object.hasOwn(progressStatuses, value)) setStatus(value as ProcessStatus); }}
        options={Object.entries(progressStatuses).map(([value, detail]) => ({ value, label: detail.label }))} />
      <SelectInput label="Assigned owner" value={owner} onChange={setOwner}
        options={people.map(({ name }) => ({ value: name, label: name }))} emptyLabel="Unassigned" />
      <TextArea label="Progress note" value={note} onChange={setNote} rows={4}
        error={attempted && note.trim().length > 4000 ? "Keep the note under 4,000 characters." : undefined} />
      <TextInput label="Delivery link" type="url" value={delivery} onChange={setDelivery} maxLength={2048}
        hint="Link to the run, report or other evidence."
        error={attempted && !validLink ? "Enter a valid HTTP or HTTPS link." : undefined} />
    </Drawer>
  );
}

export function StepEditor({ step, phases, onClose }: { step: FrameworkStep; phases: string[]; onClose: () => void }) {
  const [phase, setPhase] = useState(step.phase);
  const [owner, setOwner] = useState(step.owner);
  const [action, setAction] = useState(step.action);
  const [deliverable, setDeliverable] = useState(step.deliverable);
  const [note, setNote] = useState(step.note ?? "");
  const [attempted, setAttempted] = useState(false);
  const save = useOntikMutation((body: Record<string, unknown>) => ontikApi.patchProcessStep(step.id, body), {
    success: `${step.id} updated`, onSuccess: onClose,
  });
  const tooLong = [action, deliverable, note].some((value) => value.trim().length > 4000);
  return (
    <Drawer open title={`Edit ${step.id} step`} description="Update the process instructions for all projects."
      onOpenChange={(open) => { if (!open) onClose(); }} pending={save.isPending} error={save.error}
      onSubmit={() => {
        setAttempted(true);
        if (!phase || !owner.trim() || !action.trim() || !deliverable.trim() || tooLong) return;
        save.mutate({
          ...(phase !== step.phase && { phase }),
          ...(owner.trim() !== step.owner && { owner: owner.trim() }),
          ...(action.trim() !== step.action && { action: action.trim() }),
          ...(deliverable.trim() !== step.deliverable && { deliverable: deliverable.trim() }),
          note: note.trim() || null,
        });
      }}>
      <SelectInput label="Phase" value={phase} onChange={setPhase} required
        options={phases.map((name) => ({ value: name, label: name }))}
        error={attempted && !phase ? "Choose a phase." : undefined} />
      <TextInput label="Owners" value={owner} onChange={setOwner} required maxLength={300}
        hint="Separate roles with a plus sign, for example QA + PM/DM."
        error={attempted && !owner.trim() ? "Enter at least one owner." : undefined} />
      <TextArea label="Action" value={action} onChange={setAction} required rows={4}
        error={attempted && (!action.trim() || action.trim().length > 4000) ? "Enter an action up to 4,000 characters." : undefined} />
      <TextArea label="Deliverable" value={deliverable} onChange={setDeliverable} required
        error={attempted && (!deliverable.trim() || deliverable.trim().length > 4000) ? "Enter a deliverable up to 4,000 characters." : undefined} />
      <TextArea label="Step note" value={note} onChange={setNote}
        error={attempted && note.trim().length > 4000 ? "Keep the note under 4,000 characters." : undefined} />
    </Drawer>
  );
}
