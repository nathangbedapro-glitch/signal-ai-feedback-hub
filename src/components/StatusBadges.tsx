import { AlertCircle, CheckCircle2, Clock, Loader2, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getDecisionLabel, getProcessingLabel, getUrgencyLabel } from "@/lib/feedback-types";

export function DecisionBadge({
  status,
  compact = false,
}: {
  status: string | null | undefined;
  compact?: boolean;
}) {
  const key = status ?? "none";
  const label = getDecisionLabel(key);

  if (key === "validated") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-success/25 bg-success-surface px-2 py-0.5 text-xs font-medium text-success">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (key === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-destructive/25 bg-error-surface px-2 py-0.5 text-xs font-medium text-destructive">
        <XCircle className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (key === "suggestion") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-ai-border bg-ai-surface px-2 py-0.5 text-xs font-medium text-ai">
        <Sparkles className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      <Clock className="h-3 w-3 shrink-0" />
      <span>{compact ? "Aucune décision" : label}</span>
    </span>
  );
}

export function ProcessingBadge({ status }: { status: string | null | undefined }) {
  const key = status ?? "pending";
  const label = getProcessingLabel(key);

  if (key === "error") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-destructive/25 bg-error-surface px-2 py-0.5 text-xs font-medium text-destructive">
        <AlertCircle className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (key === "processing") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-ai-border bg-ai-surface px-2 py-0.5 text-xs font-medium text-ai">
        <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
        <span>{label}</span>
      </span>
    );
  }
  if (key === "analyzed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-warning/30 bg-warning-surface px-2 py-0.5 text-xs font-medium text-warning">
      <Clock className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string | null | undefined }) {
  const key = urgency ?? "unknown";
  const label = getUrgencyLabel(key);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
        key === "high" && "border-destructive/25 bg-error-surface text-destructive",
        key === "medium" && "border-warning/30 bg-warning-surface text-warning",
        key === "low" && "border-border bg-muted text-muted-foreground",
        key !== "high" &&
          key !== "medium" &&
          key !== "low" &&
          "border-border bg-card text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          key === "high" && "bg-destructive",
          key === "medium" && "bg-warning",
          key === "low" && "bg-muted-foreground/60",
          key !== "high" && key !== "medium" && key !== "low" && "bg-muted-foreground/40",
        )}
      />
      <span>{label}</span>
    </span>
  );
}
