import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DEMO_MODE } from "@/lib/demo-mode";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CATEGORY_LABELS,
  CATEGORY_VALUES,
  FEATURE_LABELS,
  FEATURE_VALUES,
  URGENCY_LABELS,
  URGENCY_VALUES,
  formatDateFr,
  getCategoryLabel,
  getFeatureLabel,
  getSentimentLabel,
  getUrgencyLabel,
  type FeedbackCategory,
  type FeedbackFeature,
  type FeedbackOverviewRow,
  type FeedbackUrgency,
  type HumanReviewColumns,
  type ReviewStatus,
} from "@/lib/feedback-types";
import {
  FeedbackServiceError,
  fetchHumanReviewByFeedbackId,
  submitHumanReview,
  type ReviewUpdateDraft,
} from "@/lib/feedback-service";
import { DecisionBadge, ProcessingBadge, UrgencyBadge } from "./StatusBadges";

const UNCHANGED_SENTINEL = "__unchanged__";
const CLEAR_SENTINEL = "__clear__";
const MAX_NOTES_LENGTH = 1000;

interface FeedbackDetailProps {
  item: FeedbackOverviewRow;
  onUpdated: (row: FeedbackOverviewRow) => void;
  onBackMobile?: () => void;
}

export function FeedbackDetail({ item, onUpdated, onBackMobile }: FeedbackDetailProps) {
  const isExistingReview = item.review_status !== null;
  const canDecide = item.analysis_id !== null;

  const [humanReviewAccessible, setHumanReviewAccessible] = useState(false);
  const [initialHuman, setInitialHuman] = useState<HumanReviewColumns | null>(null);
  const [loadingHuman, setLoadingHuman] = useState(false);

  // Form state: UNCHANGED_SENTINEL means "do not send in UPDATE" (preserves existing correction)
  const [categoryVal, setCategoryVal] = useState<string>(CLEAR_SENTINEL);
  const [featureVal, setFeatureVal] = useState<string>(CLEAR_SENTINEL);
  const [urgencyVal, setUrgencyVal] = useState<string>(CLEAR_SENTINEL);
  const [notesVal, setNotesVal] = useState<string>(item.human_notes ?? "");
  const [notesDirty, setNotesDirty] = useState(false);

  const [savingAction, setSavingAction] = useState<ReviewStatus | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFormError(null);
    setNotesDirty(false);
    setNotesVal(item.human_notes ?? "");

    if (!isExistingReview) {
      setHumanReviewAccessible(true);
      setInitialHuman(null);
      setCategoryVal(CLEAR_SENTINEL);
      setFeatureVal(CLEAR_SENTINEL);
      setUrgencyVal(CLEAR_SENTINEL);
      return;
    }

    setLoadingHuman(true);
    fetchHumanReviewByFeedbackId(item.feedback_id)
      .then((res) => {
        if (cancelled) return;
        setHumanReviewAccessible(res.accessible);
        setInitialHuman(res.data);
        if (res.accessible && res.data) {
          setCategoryVal(res.data.human_category ?? CLEAR_SENTINEL);
          setFeatureVal(res.data.human_feature ?? CLEAR_SENTINEL);
          setUrgencyVal(res.data.human_urgency ?? CLEAR_SENTINEL);
          setNotesVal(res.data.human_notes ?? "");
        } else {
          // Cannot read human_reviews directly: keep unchanged sentinel so we never overwrite with null
          setCategoryVal(UNCHANGED_SENTINEL);
          setFeatureVal(UNCHANGED_SENTINEL);
          setUrgencyVal(UNCHANGED_SENTINEL);
          setNotesVal(item.human_notes ?? "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHuman(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item.feedback_id, item.review_status, item.human_notes, isExistingReview]);

  const resolveNullableSelect = <T extends string>(val: string): T | null =>
    val === CLEAR_SENTINEL || val === UNCHANGED_SENTINEL ? null : (val as T);

  const handleDecision = async (targetStatus: ReviewStatus) => {
    if (!canDecide || savingAction) return;
    setFormError(null);

    const trimmedNotes = notesVal.trim();
    if (trimmedNotes.length > MAX_NOTES_LENGTH) {
      setFormError("La note ne peut pas dépasser 1 000 caractères.");
      return;
    }

    setSavingAction(targetStatus);
    try {
      if (!isExistingReview) {
        const updated = await submitHumanReview({
          feedbackId: item.feedback_id,
          analysisId: item.analysis_id,
          isExistingReview: false,
          insertPayload: {
            review_status: targetStatus,
            human_category: resolveNullableSelect<FeedbackCategory>(categoryVal),
            human_feature: resolveNullableSelect<FeedbackFeature>(featureVal),
            human_urgency: resolveNullableSelect<FeedbackUrgency>(urgencyVal),
            human_notes: trimmedNotes === "" ? null : trimmedNotes,
          },
        });
        onUpdated(updated);
        toast.success(targetStatus === "validated" ? "Analyse validée." : "Analyse rejetée.", {
          description: DEMO_MODE ? "Simulation : rien n'est enregistré." : undefined,
        });
      } else {
        const patch: ReviewUpdateDraft = {};

        if (targetStatus !== item.review_status) {
          patch.review_status = targetStatus;
        }

        if (categoryVal !== UNCHANGED_SENTINEL) {
          const nextCat = resolveNullableSelect<FeedbackCategory>(categoryVal);
          if (!humanReviewAccessible || nextCat !== (initialHuman?.human_category ?? null)) {
            patch.human_category = nextCat;
          }
        }

        if (featureVal !== UNCHANGED_SENTINEL) {
          const nextFeat = resolveNullableSelect<FeedbackFeature>(featureVal);
          if (!humanReviewAccessible || nextFeat !== (initialHuman?.human_feature ?? null)) {
            patch.human_feature = nextFeat;
          }
        }

        if (urgencyVal !== UNCHANGED_SENTINEL) {
          const nextUrg = resolveNullableSelect<FeedbackUrgency>(urgencyVal);
          if (!humanReviewAccessible || nextUrg !== (initialHuman?.human_urgency ?? null)) {
            patch.human_urgency = nextUrg;
          }
        }

        const baselineNotes = humanReviewAccessible
          ? (initialHuman?.human_notes ?? "")
          : (item.human_notes ?? "");
        if (notesDirty && trimmedNotes !== baselineNotes.trim()) {
          patch.human_notes = trimmedNotes === "" ? null : trimmedNotes;
        }

        const updated = await submitHumanReview({
          feedbackId: item.feedback_id,
          analysisId: item.analysis_id,
          isExistingReview: true,
          updatePayload: patch,
        });
        onUpdated(updated);
        toast.success("Décision mise à jour.", {
          description: DEMO_MODE ? "Simulation : rien n'est enregistré." : undefined,
        });
      }
    } catch (err) {
      if (err instanceof FeedbackServiceError) {
        if (err.refreshedRow) {
          onUpdated(err.refreshedRow);
        }
        setFormError(err.message);
        toast.error(err.message);
      } else {
        const fallback = "Une erreur est survenue lors de l'enregistrement.";
        setFormError(fallback);
        toast.error(fallback);
      }
    } finally {
      setSavingAction(null);
    }
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {onBackMobile && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackMobile}
              className="-ml-2 h-8 px-2 text-xs text-muted-foreground hover:text-foreground lg:hidden"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Retour à la liste
            </Button>
          )}
          <DecisionBadge status={item.decision_status} />
          <ProcessingBadge status={item.processing_status} />
        </div>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {formatDateFr(item.created_at, true)}
        </span>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
        {/* Error banner when processing_status === error */}
        {item.processing_status === "error" && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-error-surface px-3.5 py-3 text-xs text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">Erreur lors du traitement automatique</p>
              {item.last_error_code && (
                <p className="mt-0.5 font-mono text-[11px] opacity-90">
                  Code : {item.last_error_code}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Section 1: Informations */}
        <section
          aria-labelledby="section-info"
          className="rounded-lg border border-border bg-card p-4"
        >
          <h2
            id="section-info"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            1. Informations
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Source</dt>
              <dd className="mt-0.5 font-medium text-foreground">{item.source ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Date de réception</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {formatDateFr(item.created_at, true)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Référence</dt>
              <dd
                className="mt-0.5 truncate font-mono text-xs text-foreground"
                title={item.external_submission_id ?? item.feedback_id}
              >
                {item.external_submission_id ?? item.feedback_id}
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 2: Retour original (strictly plain text) */}
        <section
          aria-labelledby="section-raw"
          className="rounded-lg border border-border bg-card p-4"
        >
          <h2
            id="section-raw"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            2. Retour original
          </h2>
          <p className="mt-3 whitespace-pre-wrap break-words rounded-md bg-background p-3.5 text-sm leading-relaxed text-foreground">
            {item.raw_text ?? "Aucun texte disponible."}
          </p>
        </section>

        {/* Section 3: Analyse IA (read-only, distinct AI surface) */}
        <section
          aria-labelledby="section-ai"
          className="rounded-lg border border-ai-border bg-ai-surface/60 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="section-ai"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ai"
            >
              <Sparkles className="h-3.5 w-3.5" />
              3. Analyse IA · Suggestion en lecture seule
            </h2>
            {item.ai_model && (
              <span className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {item.ai_model}
              </span>
            )}
          </div>

          {item.has_newer_analysis && (
            <div className="mt-3 flex items-center gap-2 rounded-md border border-warning/30 bg-warning-surface px-3 py-2 text-xs text-warning">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Une tentative d'analyse plus récente existe.</span>
            </div>
          )}

          {!item.analysis_id ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {item.processing_status === "processing"
                ? "L'analyse IA est en cours de génération."
                : item.processing_status === "pending"
                  ? "Ce retour est en attente d'analyse IA."
                  : "Aucune analyse IA disponible pour ce retour."}
            </p>
          ) : (
            <div className="mt-3 space-y-3.5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Résumé IA</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {item.ai_summary ?? "—"}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-md border border-ai-border/70 bg-card px-3 py-2">
                  <dt className="text-[11px] text-muted-foreground">Catégorie IA</dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {getCategoryLabel(item.ai_category)}
                  </dd>
                </div>
                <div className="rounded-md border border-ai-border/70 bg-card px-3 py-2">
                  <dt className="text-[11px] text-muted-foreground">Fonctionnalité IA</dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {getFeatureLabel(item.ai_feature)}
                  </dd>
                </div>
                <div className="rounded-md border border-ai-border/70 bg-card px-3 py-2">
                  <dt className="text-[11px] text-muted-foreground">Urgence IA</dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {getUrgencyLabel(item.ai_urgency)}
                  </dd>
                </div>
                <div className="rounded-md border border-ai-border/70 bg-card px-3 py-2">
                  <dt className="text-[11px] text-muted-foreground">Sentiment IA</dt>
                  <dd className="mt-0.5 text-xs font-medium text-foreground">
                    {getSentimentLabel(item.ai_sentiment)}
                  </dd>
                </div>
              </dl>

              {item.ai_reason && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Justification IA</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.ai_reason}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Section 4: Décision humaine */}
        <section
          aria-labelledby="section-human"
          className="rounded-lg border border-border bg-card p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="section-human"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground"
            >
              <UserCheck className="h-3.5 w-3.5 text-success" />
              4. Décision humaine
            </h2>
            {item.reviewed_at && (
              <span className="text-xs text-muted-foreground">
                Revue le {formatDateFr(item.reviewed_at, true)}
              </span>
            )}
          </div>

          {/* Authoritative final values from feedback_overview */}
          <div className="mt-3 rounded-md border border-border bg-background p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Valeurs finales retenues
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <UrgencyBadge urgency={item.final_urgency} />
              <span className="rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground">
                {getCategoryLabel(item.final_category)}
              </span>
              <span className="rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground">
                {getFeatureLabel(item.final_feature)}
              </span>
            </div>
          </div>

          {!canDecide ? (
            <p className="mt-4 text-xs text-muted-foreground">
              Les actions de validation sont désactivées tant qu'aucune analyse IA n'est associée à
              ce retour.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="human-category" className="text-xs text-muted-foreground">
                    Correction catégorie
                  </Label>
                  <Select
                    value={categoryVal}
                    onValueChange={setCategoryVal}
                    disabled={savingAction !== null || loadingHuman}
                  >
                    <SelectTrigger id="human-category" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {isExistingReview && !humanReviewAccessible && (
                        <SelectItem value={UNCHANGED_SENTINEL}>Inchangée</SelectItem>
                      )}
                      <SelectItem value={CLEAR_SENTINEL}>Aucune correction (IA)</SelectItem>
                      {CATEGORY_VALUES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="human-feature" className="text-xs text-muted-foreground">
                    Correction fonctionnalité
                  </Label>
                  <Select
                    value={featureVal}
                    onValueChange={setFeatureVal}
                    disabled={savingAction !== null || loadingHuman}
                  >
                    <SelectTrigger id="human-feature" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {isExistingReview && !humanReviewAccessible && (
                        <SelectItem value={UNCHANGED_SENTINEL}>Inchangée</SelectItem>
                      )}
                      <SelectItem value={CLEAR_SENTINEL}>Aucune correction (IA)</SelectItem>
                      {FEATURE_VALUES.map((feat) => (
                        <SelectItem key={feat} value={feat}>
                          {FEATURE_LABELS[feat]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="human-urgency" className="text-xs text-muted-foreground">
                    Correction urgence
                  </Label>
                  <Select
                    value={urgencyVal}
                    onValueChange={setUrgencyVal}
                    disabled={savingAction !== null || loadingHuman}
                  >
                    <SelectTrigger id="human-urgency" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {isExistingReview && !humanReviewAccessible && (
                        <SelectItem value={UNCHANGED_SENTINEL}>Inchangée</SelectItem>
                      )}
                      <SelectItem value={CLEAR_SENTINEL}>Aucune correction (IA)</SelectItem>
                      {URGENCY_VALUES.map((urg) => (
                        <SelectItem key={urg} value={urg}>
                          {URGENCY_LABELS[urg]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="human-notes" className="text-xs text-muted-foreground">
                    Note de décision
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    {notesVal.length} / {MAX_NOTES_LENGTH}
                  </span>
                </div>
                <Textarea
                  id="human-notes"
                  value={notesVal}
                  onChange={(e) => {
                    setNotesVal(e.target.value);
                    setNotesDirty(true);
                  }}
                  maxLength={MAX_NOTES_LENGTH}
                  rows={3}
                  disabled={savingAction !== null || loadingHuman}
                  placeholder="Ajouter un contexte produit ou une précision sur la décision…"
                  className="resize-none text-sm"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {formError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  type="button"
                  onClick={() => handleDecision("validated")}
                  disabled={savingAction !== null || loadingHuman}
                  className="bg-success text-primary-foreground hover:bg-success/90"
                >
                  {savingAction === "validated" ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  )}
                  {item.review_status === "validated"
                    ? "Mettre à jour (Validé)"
                    : "Valider l'analyse"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDecision("rejected")}
                  disabled={savingAction !== null || loadingHuman}
                  className="border-destructive/30 text-destructive hover:bg-error-surface hover:text-destructive"
                >
                  {savingAction === "rejected" ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="mr-1.5 h-4 w-4" />
                  )}
                  {item.review_status === "rejected"
                    ? "Mettre à jour (Rejeté)"
                    : "Rejeter l'analyse"}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
