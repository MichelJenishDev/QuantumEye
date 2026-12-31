import { Layers } from "lucide-react";

import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ModuleStatus } from "@/types/api";

interface ModuleBoundaryCardProps {
  status: ModuleStatus;
}

export function ModuleBoundaryCard({ status }: ModuleBoundaryCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">{status.name}</CardTitle>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            {status.description}
          </CardDescription>
        </div>
        <StatusBadge readiness={status.readiness} />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 rounded-md border border-border bg-background/60 p-3 text-xs sm:grid-cols-2">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Module Boundary
            </p>
            <p className="mt-1 font-mono text-foreground">{status.owner_boundary}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Pipeline Stage ID
            </p>
            <p className="mt-1 font-mono text-foreground">{status.stage}</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground">
            Planned Dependencies
          </p>
          <div className="flex flex-wrap gap-1.5">
            {status.planned_dependencies.map((dep) => (
              <Badge key={dep} variant="secondary" className="font-mono text-[11px]">
                {dep}
              </Badge>
            ))}
          </div>
        </div>

        <p className="rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-300/90">
          {status.note}
        </p>
      </CardContent>
    </Card>
  );
}
