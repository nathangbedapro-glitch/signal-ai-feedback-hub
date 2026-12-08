import { AlertCircle, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  DECISION_STATUS_LABELS,
  DECISION_STATUS_VALUES,
  URGENCY_LABELS,
  URGENCY_VALUES,
  formatDateFr,
  getCategoryLabel,
  getFeatureLabel,
  type FeedbackOverviewRow,
} from "@/lib/feedback-types";
import { DecisionBadge, ProcessingBadge, UrgencyBadge } from "./StatusBadges";

export interface FeedbackFilters {
  search: string;
  decisionStatus: string;
  urgency: string;
  source: string;
}

interface FeedbackListProps {
  items: FeedbackOverviewRow[];
  filteredItems: FeedbackOverviewRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  filters: FeedbackFilters;
  onFiltersChange: (next: FeedbackFilters) => void;
  availableSources: string[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function FeedbackList({
  items,
  filteredItems,
  selectedId,
  onSelect,
  filters,
  onFiltersChange,
  availableSources,
  isLoading,
  errorMessage,
  onRetry,
}: FeedbackListProps) {
  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.decisionStatus !== "all" ||
    filters.urgency !== "all" ||
    filters.source !== "all";

  const resetFilters = () =>
    onFiltersChange({ search: "", decisionStatus: "all", urgency: "all", source: "all" });

  return (
    <div className="flex h-full flex-col bg-card">
      {/* Header & Filters */}
      <div className="border-b border-border px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Retours utilisateurs
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isLoading
                ? "Chargement des retours…"
                : `${filteredItems.length} retour${filteredItems.length > 1 ? "s" : ""} affiché${filteredItems.length > 1 ? "s" : ""}${
                    items.length !== filteredItems.length ? ` sur ${items.length}` : ""
                  }`}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRetry}
            disabled={isLoading}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Actualiser la liste"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            <span className="hidden sm:inline">Actualiser</span>
          </Button>
        </div>

        {/* Local search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            placeholder="Rechercher dans les retours chargés…"
            aria-label="Rechercher dans les retours chargés"
            className="h-9 bg-background pl-9 pr-8 text-sm"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, search: "" })}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter dropdowns */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <Select
            value={filters.decisionStatus}
            onValueChange={(value) => onFiltersChange({ ...filters, decisionStatus: value })}
          >
            <SelectTrigger
              className="h-8 w-auto min-w-[140px] bg-background text-xs"
              aria-label="Filtrer par décision"
            >
              <SelectValue placeholder="Décision" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les décisions</SelectItem>
              {DECISION_STATUS_VALUES.map((status) => (
                <SelectItem key={status} value={status}>
                  {DECISION_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.urgency}
            onValueChange={(value) => onFiltersChange({ ...filters, urgency: value })}
          >
            <SelectTrigger
              className="h-8 w-auto min-w-[120px] bg-background text-xs"
              aria-label="Filtrer par urgence"
            >
              <SelectValue placeholder="Urgence" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes urgences</SelectItem>
              {URGENCY_VALUES.map((urgency) => (
                <SelectItem key={urgency} value={urgency}>
                  {URGENCY_LABELS[urgency]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.source}
            onValueChange={(value) => onFiltersChange({ ...filters, source: value })}
          >
            <SelectTrigger
              className="h-8 w-auto min-w-[120px] bg-background text-xs"
              aria-label="Filtrer par source"
            >
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes sources</SelectItem>
              {availableSources.map((src) => (
                <SelectItem key={src} value={src}>
                  {src}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Réinitialiser
            </Button>
          )}
        </div>
      </div>

      {/* List content */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="space-y-2.5 px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-20 rounded-md" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <div className="flex gap-2 pt-1">
                  <Skeleton className="h-5 w-20 rounded-md" />
                  <Skeleton className="h-5 w-24 rounded-md" />
                  <Skeleton className="h-5 w-16 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-surface text-destructive">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">
              Impossible de charger les retours
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">{errorMessage}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-4">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Réessayer
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              Aucun retour visible (liste vide ou accès non autorisé).
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-4">
              Actualiser
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              Aucun retour ne correspond aux filtres actifs.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="mt-4"
            >
              Réinitialiser les filtres
            </Button>
          </div>
        ) : (
          <ul
            role="listbox"
            aria-label="Liste des retours utilisateurs"
            className="divide-y divide-border"
          >
            {filteredItems.map((item) => {
              const isSelected = item.feedback_id === selectedId;
              const excerpt = (item.raw_text ?? "").trim() || "Texte indisponible";
              return (
                <li key={item.feedback_id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.feedback_id)}
                    className={cn(
                      "w-full border-l-2 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6",
                      isSelected
                        ? "border-l-primary bg-accent/60"
                        : "border-l-transparent hover:bg-muted/50",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                        <span className="truncate font-medium text-foreground">
                          {item.source ?? "Source inconnue"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{formatDateFr(item.created_at)}</span>
                      </div>
                      <DecisionBadge status={item.decision_status} compact />
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-foreground">
                      {excerpt}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <UrgencyBadge urgency={item.final_urgency} />
                      {item.final_category && (
                        <span className="rounded-md border border-border bg-background px-2 py-0.5 text-xs text-foreground">
                          {getCategoryLabel(item.final_category)}
                        </span>
                      )}
                      {item.final_feature && (
                        <span className="rounded-md border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground">
                          {getFeatureLabel(item.final_feature)}
                        </span>
                      )}
                      {item.processing_status && item.processing_status !== "analyzed" && (
                        <ProcessingBadge status={item.processing_status} />
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
