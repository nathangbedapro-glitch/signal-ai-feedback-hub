// Stand-in for ../feedback-service in demo builds. Decisions live in memory only:
// reloading the page resets the demonstration. Final values follow the same rules
// as the feedback_overview view used by the private mode.
import { FeedbackServiceError } from "../feedback-errors";
import type { FeedbackOverviewRow, HumanReviewColumns, ReviewStatus } from "../feedback-types";
import type {
  HumanReviewReadResult,
  ReviewUpdateDraft,
  SubmitHumanReviewParams,
} from "../feedback-service";
import { DEMO_CASES, DEMO_MODEL, DEMO_PROMPT_VERSION } from "./fixtures";

export { FeedbackServiceError };
export type { HumanReviewReadResult, ReviewUpdateDraft, SubmitHumanReviewParams };

type Review = HumanReviewColumns & { review_status: ReviewStatus; reviewed_at: string };

const reviews = new Map<string, Review>();
// Illustrative dates, not taken from any execution log.
const FIRST_DATE = Date.parse("2026-12-04T08:00:00Z");
const MAX_NOTES = 1000;

const pad = (n: number) => String(n).padStart(3, "0");

function toRow(index: number): FeedbackOverviewRow {
  const item = DEMO_CASES[index]!;
  const id = `demo-${pad(index + 1)}`;
  const date = new Date(FIRST_DATE + index * 7 * 60_000).toISOString();
  const ai = item.analysis;
  const review = reviews.get(id);
  const rejected = review?.review_status === "rejected";
  const final = (human: string | null | undefined, suggested: string | undefined) =>
    rejected ? (human ?? null) : (human ?? suggested ?? null);

  return {
    feedback_id: id,
    source: item.source,
    external_submission_id: id,
    raw_text: item.text,
    processing_status: ai ? "analyzed" : "error",
    last_error_code: item.errorCode,
    created_at: date,
    updated_at: review?.reviewed_at ?? date,
    decision_status: review?.review_status ?? (ai ? "suggestion" : "none"),
    review_status: review?.review_status ?? null,
    reviewed_by: review ? "demo-visitor" : null,
    reviewed_at: review?.reviewed_at ?? null,
    human_notes: review?.human_notes ?? null,
    analysis_id: ai ? `demo-analysis-${pad(index + 1)}` : null,
    analysis_created_at: ai ? date : null,
    ai_model: ai ? DEMO_MODEL : null,
    prompt_version: ai ? DEMO_PROMPT_VERSION : null,
    ai_summary: ai?.summary ?? null,
    ai_category: ai?.category ?? null,
    ai_sentiment: ai?.sentiment ?? null,
    ai_feature: ai?.feature ?? null,
    ai_urgency: ai?.urgency ?? null,
    ai_reason: ai?.reason ?? null,
    final_category: final(review?.human_category, ai?.category),
    final_feature: final(review?.human_feature, ai?.feature),
    final_urgency: final(review?.human_urgency, ai?.urgency),
    final_sentiment: rejected ? null : (ai?.sentiment ?? null),
    final_summary: rejected ? null : (ai?.summary ?? null),
    has_newer_analysis: false,
  };
}

const indexOf = (feedbackId: string) =>
  DEMO_CASES.findIndex((_, i) => `demo-${pad(i + 1)}` === feedbackId);

export async function fetchFeedbackOverview(): Promise<FeedbackOverviewRow[]> {
  return DEMO_CASES.map((_, i) => toRow(i)).reverse();
}

export async function fetchFeedbackOverviewById(
  feedbackId: string,
): Promise<FeedbackOverviewRow | null> {
  const index = indexOf(feedbackId);
  return index < 0 ? null : toRow(index);
}

export async function fetchHumanReviewByFeedbackId(
  feedbackId: string,
): Promise<HumanReviewReadResult> {
  const review = reviews.get(feedbackId);
  if (!review) return { accessible: true, data: null };
  const { human_category, human_feature, human_urgency, human_notes } = review;
  return {
    accessible: true,
    data: { human_category, human_feature, human_urgency, human_notes },
  };
}

export async function submitHumanReview(
  params: SubmitHumanReviewParams,
): Promise<FeedbackOverviewRow> {
  const { feedbackId, analysisId, insertPayload, updatePayload } = params;
  const index = indexOf(feedbackId);
  if (!analysisId || index < 0 || !DEMO_CASES[index]!.analysis) {
    throw new FeedbackServiceError(
      "Aucune analyse IA n'est disponible pour enregistrer une décision.",
      "validation",
    );
  }

  const existing = reviews.get(feedbackId);
  const patch = existing ? (updatePayload ?? {}) : insertPayload;
  if (!patch) {
    throw new FeedbackServiceError("Données de décision incomplètes.", "validation");
  }
  if (patch.human_notes && patch.human_notes.length > MAX_NOTES) {
    throw new FeedbackServiceError("La note ne peut pas dépasser 1 000 caractères.", "validation");
  }

  if (!existing || Object.keys(patch).length > 0) {
    reviews.set(feedbackId, {
      ...(existing ?? {}),
      ...patch,
      reviewed_at: new Date().toISOString(),
    } as Review);
  }
  return toRow(index);
}
