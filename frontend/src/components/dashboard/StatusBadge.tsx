import { Badge } from "@/components/ui/badge";
import type { ModuleStatus } from "@/types/api";

interface StatusBadgeProps {
  readiness: ModuleStatus["readiness"];
}

export function StatusBadge({ readiness }: StatusBadgeProps) {
  if (readiness === "operational") {
    return <Badge variant="success">Operational</Badge>;
  }
  if (readiness === "scaffolded") {
    return <Badge variant="default">Scaffolded</Badge>;
  }
  return <Badge variant="warning">Awaiting Specification</Badge>;
}
