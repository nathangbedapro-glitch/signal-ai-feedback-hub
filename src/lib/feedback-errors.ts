import type { FeedbackOverviewRow } from "./feedback-types";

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
