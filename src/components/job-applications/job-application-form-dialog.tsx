"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  APPLICATION_METHOD_LABEL,
  APPLICATION_METHOD_ORDER,
  STATUS_LABEL,
  STATUS_ORDER,
} from "./status";
import { useCreateJobApplication, useUpdateJobApplication } from "@/hooks/use-job-applications";
import { extractErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { JobApplication } from "@/lib/types";

const NONE = "__none__";

const formSchema = z.object({
  companyName: z.string().min(1, "Company name is required").max(150),
  role: z.string().min(1, "Role is required").max(150),
  jobUrl: z.union([z.url("Enter a valid URL"), z.literal("")]).optional(),
  appliedDate: z.date(),
  deadline: z.date().nullable(),
  status: z.enum(["NOT_APPLIED", "APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "REJECTED"]),
  applicationMethod: z.enum(["EMAIL", "FORM", NONE]),
  description: z.string().max(10000).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function JobApplicationFormDialog({
  jobApplication,
  trigger,
}: {
  jobApplication?: JobApplication;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateJobApplication();
  const updateMutation = useUpdateJobApplication();
  const isEdit = Boolean(jobApplication);

  const buildDefaults = (): FormValues => ({
    companyName: jobApplication?.companyName ?? "",
    role: jobApplication?.role ?? "",
    jobUrl: jobApplication?.jobUrl ?? "",
    appliedDate: jobApplication ? new Date(jobApplication.appliedDate) : new Date(),
    deadline: jobApplication?.deadline ? new Date(jobApplication.deadline) : null,
    status: jobApplication?.status ?? "APPLIED",
    applicationMethod: jobApplication?.applicationMethod ?? NONE,
    description: jobApplication?.description ?? "",
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: buildDefaults(),
  });

  useEffect(() => {
    if (open) reset(buildDefaults());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, jobApplication, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        companyName: values.companyName,
        role: values.role,
        jobUrl: values.jobUrl || undefined,
        appliedDate: values.appliedDate.toISOString(),
        deadline: values.deadline ? values.deadline.toISOString() : null,
        status: values.status,
        applicationMethod: values.applicationMethod === NONE ? null : values.applicationMethod,
        description: values.description || undefined,
      };
      if (isEdit && jobApplication) {
        await updateMutation.mutateAsync({ id: jobApplication.id, payload });
        toast.success("Job application updated");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Job application saved");
      }
      setOpen(false);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Could not save job application"));
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg">
        <DialogHeader className="shrink-0">
          <DialogTitle>{isEdit ? "Edit job application" : "Log a job application"}</DialogTitle>
          <DialogDescription>
            Paste the job post below — company, role, and stage are quick top-line fields so the
            list stays scannable.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="-mx-1 flex-1 space-y-4 overflow-y-auto px-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company</Label>
              <Input id="companyName" placeholder="Acme Corp" {...register("companyName")} />
              {errors.companyName && (
                <p className="text-sm text-destructive">{errors.companyName.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input id="role" placeholder="Senior Frontend Engineer" {...register("role")} />
              {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Stage</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_ORDER.map((status) => (
                        <SelectItem key={status} value={status}>
                          {STATUS_LABEL[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Controller
                control={control}
                name="appliedDate"
                render={({ field }) => (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="size-4" />
                        {field.value ? format(field.value, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => date && field.onChange(date)}
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Deadline (optional)</Label>
            <Controller
              control={control}
              name="deadline"
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="size-4" />
                      {field.value ? format(field.value, "PPP") : "N/A — no deadline"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value ?? undefined}
                      onSelect={(date) => date && field.onChange(date)}
                    />
                    <div className="border-t p-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="w-full text-muted-foreground"
                        onClick={() => field.onChange(null)}
                      >
                        Set to N/A
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>

          <div className="space-y-2">
            <Label>Applied via (optional)</Label>
            <Controller
              control={control}
              name="applicationMethod"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not specified</SelectItem>
                    {APPLICATION_METHOD_ORDER.map((method) => (
                      <SelectItem key={method} value={method}>
                        {APPLICATION_METHOD_LABEL[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="jobUrl">Job link (optional)</Label>
            <Input
              id="jobUrl"
              placeholder="https://linkedin.com/jobs/view/..."
              {...register("jobUrl")}
            />
            {errors.jobUrl && <p className="text-sm text-destructive">{errors.jobUrl.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Paste the job post (optional)</Label>
            <Textarea
              id="description"
              placeholder="Paste the requirements, responsibilities, description..."
              className="min-h-32 max-h-[38vh] overflow-y-auto"
              {...register("description")}
            />
          </div>
          </div>

          <DialogFooter className="shrink-0">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
