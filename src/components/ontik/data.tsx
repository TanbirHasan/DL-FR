"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { apiClient, extractErrorMessage } from "@/lib/api/client";
import { dayKey } from "@/lib/ontik";
import type { EntryType, Workspace } from "@/lib/ontik";
import type { ProgressInput } from "@/lib/qa-process";

export const ontikKey = ["ontik"] as const;

export function useWorkspaceQuery() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [...ontikKey, user?.id],
    queryFn: async ({ signal }) => (await apiClient.get<Workspace>("/ontik/workspace", { signal })).data,
    enabled: isAuthenticated,
    gcTime: 0,
    retry: false,
  });
}

const workspace = "/ontik/workspace";
export const ontikApi = {
  saveEntry: async (type: EntryType, body: Record<string, unknown>, id?: string) => {
    if (id) await apiClient.put(`${workspace}/entries/${type}/${id}`, body);
    else await apiClient.post(`${workspace}/entries/${type}`, body);
  },
  patchProject: (id: string, body: Record<string, unknown>) => apiClient.patch(`${workspace}/projects/${id}`, body),
  patchTask: (id: string, body: Record<string, unknown>) => apiClient.patch(`${workspace}/tasks/${id}`, body),
  patchQuestion: (id: string, body: Record<string, unknown>) => apiClient.patch(`${workspace}/questions/${id}`, body),
  saveIdeas: (ideas: string) => apiClient.put(`${workspace}/training-ideas`, { ideas }),
  saveProcessProgress: (body: ProgressInput) => apiClient.put(`${workspace}/process/progress`, body),
  patchProcessStep: (id: string, body: Record<string, unknown>) => apiClient.patch(`${workspace}/process/steps/${id}`, body),
  patchProcessDocument: (file: string, body: { usage?: string[]; note: string | null }) =>
    apiClient.patch(`${workspace}/process/documents/${encodeURIComponent(file)}`, body),
};

/** Today's calendar date (yyyy-mm-dd) in the Ontik time zone. */
export const todayKey = () => dayKey(new Date().toISOString());

/**
 * One place for save behaviour: refresh the workspace, confirm with a toast, and report errors
 * as a toast as well (forms also read `error` to show it inline).
 */
export function useOntikMutation<V>(
  fn: (variables: V) => Promise<unknown>,
  options: { success?: string; silentError?: boolean; onSuccess?: () => void } = {},
) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ontikKey });
      if (options.success) toast.success(options.success);
      options.onSuccess?.();
    },
    onError: (error) => {
      if (!options.silentError) toast.error(extractErrorMessage(error, "Could not save. Try again."));
    },
  });
}
