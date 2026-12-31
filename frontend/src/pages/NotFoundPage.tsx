import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">404</p>
      <h2 className="text-2xl font-semibold">Route Not Found</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        The requested QuantumEye workspace view does not exist.
      </p>
      <Button asChild variant="outline">
        <Link to="/">Return to Overview</Link>
      </Button>
    </div>
  );
}
