import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useCreateExperiment,
  useDeleteExperiment,
  useExperiments,
} from "@/hooks/useExperiments";

const experimentSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters.").max(160),
  description: z.string().max(2000).optional(),
  protocol_spec_ref: z.string().max(120).optional(),
  tags: z.string().optional(),
});

type ExperimentFormValues = z.infer<typeof experimentSchema>;

export function ExperimentsPage() {
  const { data, isLoading, isError } = useExperiments();
  const createMutation = useCreateExperiment();
  const deleteMutation = useDeleteExperiment();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExperimentFormValues>({
    resolver: zodResolver(experimentSchema),
    defaultValues: { name: "", description: "", protocol_spec_ref: "", tags: "" },
  });

  const onSubmit = (values: ExperimentFormValues) => {
    const parsedTags = (values.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    createMutation.mutate(
      {
        name: values.name,
        description: values.description || undefined,
        protocol_spec_ref: values.protocol_spec_ref || undefined,
        tags: parsedTags,
      },
      { onSuccess: () => reset() },
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Experiment Registry</h2>
        <p className="text-sm text-muted-foreground">
          End-to-end verified SQLite persistence for draft research experiment metadata.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Register Draft Experiment</CardTitle>
          <CardDescription>
            Creates a metadata record only. No simulation or protocol execution is triggered.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="exp-name" className="text-xs font-medium text-foreground">
                Experiment Name
              </label>
              <input
                id="exp-name"
                {...register("name")}
                placeholder="e.g., Baseline Reference Draft"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exp-spec" className="text-xs font-medium text-foreground">
                Protocol Spec Reference (optional)
              </label>
              <input
                id="exp-spec"
                {...register("protocol_spec_ref")}
                placeholder="e.g., TBD-SPEC-001"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="exp-desc" className="text-xs font-medium text-foreground">
                Description
              </label>
              <input
                id="exp-desc"
                {...register("description")}
                placeholder="Research objective or notes for this draft experiment"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="exp-tags" className="text-xs font-medium text-foreground">
                Tags (comma-separated)
              </label>
              <input
                id="exp-tags"
                {...register("tags")}
                placeholder="foundation, draft"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex items-center gap-3 sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                <Plus className="h-4 w-4" />
                {createMutation.isPending ? "Saving…" : "Create Draft Experiment"}
              </Button>
              {createMutation.isError && (
                <p className="text-xs text-red-400">
                  Failed to save experiment. Ensure the backend API is running.
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stored Experiments ({data?.total ?? 0})</CardTitle>
          <CardDescription>Live records fetched from GET /api/v1/experiments.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && <p className="text-sm text-muted-foreground">Loading experiments…</p>}
          {isError && (
            <p className="text-sm text-red-400">Could not load experiments from backend API.</p>
          )}
          {!isLoading && !isError && data?.items.length === 0 && (
            <p className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No experiments registered yet. Create a draft record above to verify SQLite
              persistence.
            </p>
          )}
          {data && data.items.length > 0 && (
            <div className="divide-y divide-border rounded-md border border-border">
              {data.items.map((exp) => {
                const isExpanded = expandedId === exp.id;
                return (
                  <div key={exp.id} className="p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-foreground">{exp.name}</p>
                          <Badge variant="outline" className="font-mono uppercase">
                            {exp.status}
                          </Badge>
                          {exp.protocol_spec_ref && (
                            <Badge variant="secondary" className="font-mono">
                              {exp.protocol_spec_ref}
                            </Badge>
                          )}
                        </div>
                        {exp.description && (
                          <p className="text-xs text-muted-foreground">{exp.description}</p>
                        )}
                        {exp.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {exp.tags.map((tag) => (
                              <Badge key={tag} variant="default" className="text-[10px]">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                          aria-label={`Inspect ${exp.name}`}
                          title="Inspect experiment metadata"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(exp.id)}
                          aria-label={`Delete ${exp.name}`}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="mt-3 rounded-lg border border-blue-500/20 bg-[#050d20] p-3 font-mono text-[11px] text-slate-300">
                        <p>ID: {exp.id}</p>
                        <p>Created: {new Date(exp.created_at).toLocaleString()}</p>
                        {exp.config && Object.keys(exp.config).length > 0 && (
                          <pre className="mt-1.5 overflow-x-auto text-[10.5px] text-sky-300">
                            {JSON.stringify(exp.config, null, 2)}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
