import { ArrowRight } from "lucide-react";

import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/store/useAppStore";
import type { ModuleStatus } from "@/types/api";

interface PipelineOverviewProps {
  stages: ModuleStatus[];
}

export function PipelineOverview({ stages }: PipelineOverviewProps) {
  const { selectedStage, setSelectedStage } = useAppStore();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Research Processing Pipeline</CardTitle>
        <CardDescription>
          Modular monolith execution flow from simulation to analytics dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          {stages.map((stage, idx) => {
            const isSelected = selectedStage === stage.stage;
            return (
              <div key={stage.stage} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStage(isSelected ? null : stage.stage)}
                  className={`flex min-w-[165px] flex-col gap-2 rounded-md border px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background/60 hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      0{idx + 1}
                    </span>
                    <StatusBadge readiness={stage.readiness} />
                  </div>
                  <span className="text-xs font-medium text-foreground">{stage.name}</span>
                </button>
                {idx < stages.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-muted-foreground lg:block" />
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
