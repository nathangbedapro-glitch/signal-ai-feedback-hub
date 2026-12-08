export const REVIEW_STATUS_VALUES = ["validated", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUS_VALUES)[number];

export const DECISION_STATUS_VALUES = ["none", "suggestion", "validated", "rejected"] as const;
export type DecisionStatus = (typeof DECISION_STATUS_VALUES)[number];

export const PROCESSING_STATUS_VALUES = ["pending", "processing", "analyzed", "error"] as const;
export type ProcessingStatus = (typeof PROCESSING_STATUS_VALUES)[number];

export const CATEGORY_VALUES = [
  "bug",
  "feature_request",
  "ux_issue",
  "performance",
  "positive_feedback",
  "other",
] as const;
export type FeedbackCategory = (typeof CATEGORY_VALUES)[number];

export const FEATURE_VALUES = [
  "authentication",
  "booking",
  "calendar",
  "payment",
  "notifications",
  "dashboard",
  "account",
  "booking_management",
  "unknown",
] as const;
export type FeedbackFeature = (typeof FEATURE_VALUES)[number];

export const URGENCY_VALUES = ["high", "medium", "low", "unknown"] as const;
export type FeedbackUrgency = (typeof URGENCY_VALUES)[number];

export interface FeedbackOverviewRow {
  feedback_id: string;
  source: string | null;
  external_submission_id: string | null;
  raw_text: string | null;
  processing_status: string | null;
  last_error_code: string | null;
  created_at: string | null;
  updated_at: string | null;
  decision_status: string | null;
  review_status: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  human_notes: string | null;
  analysis_id: string | null;
  analysis_created_at: string | null;
  ai_model: string | null;
  prompt_version: string | null;
  ai_summary: string | null;
  ai_category: string | null;
  ai_sentiment: string | null;
  ai_feature: string | null;
  ai_urgency: string | null;
  ai_reason: string | null;
  final_category: string | null;
  final_feature: string | null;
  final_urgency: string | null;
  final_sentiment: string | null;
  final_summary: string | null;
  has_newer_analysis: boolean | null;
}

export interface HumanReviewColumns {
  human_category: FeedbackCategory | null;
  human_feature: FeedbackFeature | null;
  human_urgency: FeedbackUrgency | null;
  human_notes: string | null;
}

export const DECISION_STATUS_LABELS: Record<string, string> = {
  none: "Aucune décision disponible",
  suggestion: "À examiner",
  validated: "Validé",
  rejected: "Rejeté",
};

export const PROCESSING_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  processing: "Analyse en cours",
  analyzed: "Analysé",
  error: "Erreur",
};

export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: "Bug",
  feature_request: "Demande de fonctionnalité",
  ux_issue: "Problème UX",
  performance: "Performance",
  positive_feedback: "Retour positif",
  other: "Autre",
};

export const FEATURE_LABELS: Record<FeedbackFeature, string> = {
  authentication: "Authentification",
  booking: "Réservation",
  calendar: "Calendrier",
  payment: "Paiement",
  notifications: "Notifications",
  dashboard: "Tableau de bord",
  account: "Compte",
  booking_management: "Gestion des réservations",
  unknown: "Non identifiée",
};

export const URGENCY_LABELS: Record<FeedbackUrgency, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
  unknown: "Inconnue",
};

export const SENTIMENT_LABELS: Record<string, string> = {
  positive: "Positif",
  neutral: "Neutre",
  negative: "Négatif",
  mixed: "Mitigé",
  frustrated: "Frustré",
};

export function getCategoryLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return CATEGORY_LABELS[value as FeedbackCategory] ?? value;
}

export function getFeatureLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return FEATURE_LABELS[value as FeedbackFeature] ?? value;
}

export function getUrgencyLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return URGENCY_LABELS[value as FeedbackUrgency] ?? value;
}

export function getDecisionLabel(value: string | null | undefined): string {
  if (!value) return DECISION_STATUS_LABELS["none"] ?? "Aucune décision disponible";
  return DECISION_STATUS_LABELS[value] ?? value;
}

export function getProcessingLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return PROCESSING_STATUS_LABELS[value] ?? value;
}

export function getSentimentLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return SENTIMENT_LABELS[value.toLowerCase()] ?? value;
}

export function formatDateFr(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}
