import { useMemo, useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignalLogo } from "@/components/SignalLogo";
import { FeedbackList, type FeedbackFilters } from "@/components/FeedbackList";
import { FeedbackDetail } from "@/components/FeedbackDetail";
import { fetchFeedbackOverview } from "@/lib/feedback-service";
import type { FeedbackOverviewRow } from "@/lib/feedback-types";
import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/lib/demo-mode";

const FEEDBACK_QUERY_KEY = ["feedback_overview"] as const;

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Retours utilisateurs — Signal" },
      {
        name: "description",
        content:
          "Examinez, validez et corrigez les retours utilisateurs analysés par IA pour Slotly.",
      },
      { property: "og:title", content: "Retours utilisateurs — Signal" },
      {
        property: "og:description",
        content:
          "Examinez, validez et corrigez les retours utilisateurs analysés par IA pour Slotly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({ to: "/login" });
    }
    return { userEmail: data.user.email ?? "Utilisateur" };
  },
  component: FeedbackInboxPage,
});

function FeedbackInboxPage() {
  const { userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [filters, setFilters] = useState<FeedbackFilters>({
    search: "",
    decisionStatus: "all",
    urgency: "all",
    source: "all",
  });

  const {
    data: items = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: FEEDBACK_QUERY_KEY,
    queryFn: fetchFeedbackOverview,
  });

  const availableSources = useMemo(() => {
    const set = new Set<string>();
    for (const row of items) {
      if (row.source) set.add(row.source);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return items.filter((row) => {
      if (filters.decisionStatus !== "all") {
        const status = row.decision_status ?? "none";
        if (status !== filters.decisionStatus) return false;
      }
      if (filters.urgency !== "all") {
        const urg = row.final_urgency ?? "unknown";
        if (urg !== filters.urgency) return false;
      }
      if (filters.source !== "all" && row.source !== filters.source) {
        return false;
      }
      if (q) {
        const haystack = [
          row.raw_text,
          row.ai_summary,
          row.source,
          row.external_submission_id,
          row.human_notes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, filters]);

  const activeSelectedId = useMemo(() => {
    if (selectedId && filteredItems.some((r) => r.feedback_id === selectedId)) {
      return selectedId;
    }
    return filteredItems[0]?.feedback_id ?? null;
  }, [selectedId, filteredItems]);

  const selectedItem = useMemo(
    () => items.find((r) => r.feedback_id === activeSelectedId) ?? null,
    [items, activeSelectedId],
  );

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  const handleUpdatedRow = (updatedRow: FeedbackOverviewRow) => {
    queryClient.setQueryData<FeedbackOverviewRow[]>(FEEDBACK_QUERY_KEY, (prev) =>
      prev
        ? prev.map((r) => (r.feedback_id === updatedRow.feedback_id ? updatedRow : r))
        : [updatedRow],
    );
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      await navigate({ to: "/login", replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {DEMO_MODE && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-sidebar-accent px-4 py-1.5 text-xs text-sidebar-accent-foreground">
          <p className="min-w-0">
            <span className="font-medium">Mode démonstration · Données fictives</span>
            <span className="hidden text-muted-foreground md:inline">
              {" "}
              · Analyses IA préenregistrées, décisions simulées et non enregistrées
            </span>
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 rounded px-1.5 py-0.5 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Réinitialiser la démo
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Mobile header */}
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <SignalLogo size="sm" />
            <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Slotly
            </span>
          </div>
          {!DEMO_MODE && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              Déconnexion
            </Button>
          )}
        </header>

        {/* Desktop compact sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
          <div className="border-b border-sidebar-border px-4 py-4">
            <SignalLogo size="md" />
            <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-foreground text-[11px] font-semibold text-primary-foreground">
                S
              </span>
              <span className="text-xs font-medium text-foreground">Slotly</span>
            </div>
          </div>

          <nav aria-label="Navigation principale" className="flex-1 p-3">
            <div className="flex items-center gap-2.5 rounded-md bg-sidebar-accent px-3 py-2 text-sm font-medium text-sidebar-accent-foreground">
              <Inbox className="h-4 w-4 text-primary" />
              <span>Retours utilisateurs</span>
            </div>
          </nav>

          {!DEMO_MODE && (
            <div className="border-t border-sidebar-border p-3">
              <p className="truncate px-2 text-xs font-medium text-foreground" title={userEmail}>
                {userEmail}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-2 h-8 w-full justify-start px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <LogOut className="mr-2 h-3.5 w-3.5" />
                Déconnexion
              </Button>
            </div>
          )}
        </aside>

        {/* Main workspace: List + Contextual Detail */}
        <main className="flex min-h-0 flex-1 overflow-hidden">
          {/* Feedback list column */}
          <div
            className={
              mobileDetailOpen
                ? "hidden h-full w-full border-r border-border lg:block lg:w-[420px] xl:w-[460px] lg:shrink-0"
                : "h-full w-full border-r border-border lg:w-[420px] xl:w-[460px] lg:shrink-0"
            }
          >
            <FeedbackList
              items={items}
              filteredItems={filteredItems}
              selectedId={activeSelectedId}
              onSelect={handleSelect}
              filters={filters}
              onFiltersChange={setFilters}
              availableSources={availableSources}
              isLoading={isLoading}
              errorMessage={error instanceof Error ? error.message : null}
              onRetry={() => void refetch()}
            />
          </div>

          {/* Contextual detail panel */}
          <div
            className={
              mobileDetailOpen ? "h-full min-w-0 flex-1" : "hidden h-full min-w-0 flex-1 lg:block"
            }
          >
            {selectedItem ? (
              <FeedbackDetail
                item={selectedItem}
                onUpdated={handleUpdatedRow}
                onBackMobile={() => setMobileDetailOpen(false)}
              />
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Sélectionnez un retour dans la liste pour consulter l'analyse IA et enregistrer
                  une décision.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
