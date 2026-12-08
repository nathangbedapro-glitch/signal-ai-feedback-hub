import { supabase } from "./supabase";
import type {
  FeedbackCategory,
  FeedbackFeature,
  FeedbackOverviewRow,
  FeedbackUrgency,
  HumanReviewColumns,
  ReviewStatus,
} from "./feedback-types";

const OVERVIEW_COLUMNS = [
  "feedback_id",
  "source",
  "external_submission_id",
  "raw_text",
  "processing_status",
  "last_error_code",
  "created_at",
  "updated_at",
  "decision_status",
  "review_status",
  "reviewed_by",
  "reviewed_at",
  "human_notes",
  "analysis_id",
  "analysis_created_at",
  "ai_model",
  "prompt_version",
  "ai_summary",
  "ai_category",
  "ai_sentiment",
  "ai_feature",
  "ai_urgency",
  "ai_reason",
  "final_category",
  "final_feature",
  "final_urgency",
  "final_sentiment",
  "final_summary",
  "has_newer_analysis",
].join(", ");

export class FeedbackServiceError extends Error {
  readonly code: "permission" | "conflict" | "network" | "validation" | "unknown";
  readonly refreshedRow?: FeedbackOverviewRow | null;

  constructor(
    message: string,
    code: "permission" | "conflict" | "network" | "validation" | "unknown",
    refreshedRow?: FeedbackOverviewRow | null,
  ) {
    super(message);
    this.name = "FeedbackServiceError";
    this.code = code;
    if (refreshedRow !== undefined) {
      this.refreshedRow = refreshedRow;
    }
  }
}

function mapSupabaseError(error: {
  code?: string;
  message?: string;
  status?: number;
}): FeedbackServiceError {
  const code = error.code ?? "";
  const status = error.status ?? 0;
  const msg = (error.message ?? "").toLowerCase();

  if (code === "23505" || status === 409) {
    return new FeedbackServiceError(
      "Une décision existe déjà pour ce retour. Les données ont été actualisées.",
      "conflict",
    );
  }
  if (
    code === "42501" ||
    code === "PGRST301" ||
    status === 401 ||
    status === 403 ||
    msg.includes("permission") ||
    msg.includes("row-level security")
  ) {
    return new FeedbackServiceError(
      "Action non autorisée avec vos permissions actuelles.",
      "permission",
    );
  }
  if (msg.includes("fetch") || msg.includes("network") || status === 0) {
    return new FeedbackServiceError(
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
      "network",
    );
  }
  return new FeedbackServiceError(
    "Une erreur est survenue lors de l'enregistrement. Veuillez réessayer.",
    "unknown",
  );
}

export async function fetchFeedbackOverview(): Promise<FeedbackOverviewRow[]> {
  const { data, error } = await supabase
    .from("feedback_overview")
    .select(OVERVIEW_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    throw mapSupabaseError(error);
  }
  return (data ?? []) as unknown as FeedbackOverviewRow[];
}

export async function fetchFeedbackOverviewById(
  feedbackId: string,
): Promise<FeedbackOverviewRow | null> {
  const { data, error } = await supabase
    .from("feedback_overview")
    .select(OVERVIEW_COLUMNS)
    .eq("feedback_id", feedbackId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }
  return (data as unknown as FeedbackOverviewRow | null) ?? null;
}

export interface HumanReviewReadResult {
  accessible: boolean;
  data: HumanReviewColumns | null;
}

export async function fetchHumanReviewByFeedbackId(
  feedbackId: string,
): Promise<HumanReviewReadResult> {
  const { data, error } = await supabase
    .from("human_reviews")
    .select("human_category, human_feature, human_urgency, human_notes")
    .eq("feedback_id", feedbackId)
    .maybeSingle();

  if (error) {
    return { accessible: false, data: null };
  }
  if (!data) {
    return { accessible: true, data: null };
  }
  return {
    accessible: true,
    data: {
      human_category: (data.human_category as FeedbackCategory | null) ?? null,
      human_feature: (data.human_feature as FeedbackFeature | null) ?? null,
      human_urgency: (data.human_urgency as FeedbackUrgency | null) ?? null,
      human_notes: (data.human_notes as string | null) ?? null,
    },
  };
}

export interface ReviewUpdateDraft {
  review_status?: ReviewStatus;
  human_category?: FeedbackCategory | null;
  human_feature?: FeedbackFeature | null;
  human_urgency?: FeedbackUrgency | null;
  human_notes?: string | null;
}

export interface SubmitHumanReviewParams {
  feedbackId: string;
  analysisId: string | null;
  isExistingReview: boolean;
  /** Full values for INSERT (first review) */
  insertPayload?: {
    review_status: ReviewStatus;
    human_category: FeedbackCategory | null;
    human_feature: FeedbackFeature | null;
    human_urgency: FeedbackUrgency | null;
    human_notes: string | null;
  };
  /** Strictly only the fields actually modified by the user for UPDATE */
  updatePayload?: ReviewUpdateDraft;
}

export async function submitHumanReview(
  params: SubmitHumanReviewParams,
): Promise<FeedbackOverviewRow> {
  const { feedbackId, analysisId, isExistingReview, insertPayload, updatePayload } = params;

  if (!analysisId) {
    throw new FeedbackServiceError(
      "Aucune analyse IA n'est disponible pour enregistrer une décision.",
      "validation",
    );
  }

  if (!isExistingReview) {
    if (!insertPayload) {
      throw new FeedbackServiceError("Données de décision incomplètes.", "validation");
    }
    if (insertPayload.human_notes && insertPayload.human_notes.length > 1000) {
      throw new FeedbackServiceError(
        "La note ne peut pas dépasser 1 000 caractères.",
        "validation",
      );
    }

    // INSERT without .select(), strictly allowed columns only
    const { error } = await supabase.from("human_reviews").insert({
      feedback_id: feedbackId,
      analysis_id: analysisId,
      review_status: insertPayload.review_status,
      human_category: insertPayload.human_category,
      human_feature: insertPayload.human_feature,
      human_urgency: insertPayload.human_urgency,
      human_notes: insertPayload.human_notes,
    });

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === "conflict") {
        const refreshed = await fetchFeedbackOverviewById(feedbackId).catch(() => null);
        throw new FeedbackServiceError(mapped.message, "conflict", refreshed);
      }
      throw mapped;
    }
  } else {
    const allowedPatch: ReviewUpdateDraft = {};
    if (updatePayload) {
      if (updatePayload.review_status !== undefined) {
        allowedPatch.review_status = updatePayload.review_status;
      }
      if (updatePayload.human_category !== undefined) {
        allowedPatch.human_category = updatePayload.human_category;
      }
      if (updatePayload.human_feature !== undefined) {
        allowedPatch.human_feature = updatePayload.human_feature;
      }
      if (updatePayload.human_urgency !== undefined) {
        allowedPatch.human_urgency = updatePayload.human_urgency;
      }
      if (updatePayload.human_notes !== undefined) {
        if (updatePayload.human_notes && updatePayload.human_notes.length > 1000) {
          throw new FeedbackServiceError(
            "La note ne peut pas dépasser 1 000 caractères.",
            "validation",
          );
        }
        allowedPatch.human_notes = updatePayload.human_notes;
      }
    }

    if (Object.keys(allowedPatch).length === 0) {
      const current = await fetchFeedbackOverviewById(feedbackId);
      if (!current) {
        throw new FeedbackServiceError("Impossible de relire le retour.", "unknown");
      }
      return current;
    }

    // UPDATE filtered by feedback_id, ONLY modified allowed fields, without .select()
    const { error } = await supabase
      .from("human_reviews")
      .update(allowedPatch)
      .eq("feedback_id", feedbackId);

    if (error) {
      throw mapSupabaseError(error);
    }
  }

  // Authoritative re-read from feedback_overview
  const updatedRow = await fetchFeedbackOverviewById(feedbackId);
  if (!updatedRow) {
    throw new FeedbackServiceError(
      "La décision a été enregistrée, mais la relecture du retour a échoué.",
      "unknown",
    );
  }
  return updatedRow;
}
