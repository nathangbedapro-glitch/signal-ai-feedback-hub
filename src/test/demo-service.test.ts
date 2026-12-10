import { beforeEach, describe, expect, it, vi } from "vitest";

async function load() {
  vi.resetModules();
  return import("@/lib/demo/feedback-service");
}

const empty = {
  human_category: null,
  human_feature: null,
  human_urgency: null,
  human_notes: null,
};

describe("demo service", () => {
  const fetchSpy = vi.fn();
  beforeEach(() => vi.stubGlobal("fetch", fetchSpy));

  it("exposes 17 stored items, 16 analysed and one without any analysis", async () => {
    const rows = await (await load()).fetchFeedbackOverview();
    expect(rows).toHaveLength(17);
    expect(rows.filter((r) => r.analysis_id)).toHaveLength(16);
    const failed = rows.filter((r) => !r.analysis_id);
    expect(failed).toHaveLength(1);
    expect(failed[0]).toMatchObject({
      processing_status: "error",
      decision_status: "none",
      ai_summary: null,
      final_category: null,
    });
  });

  it("simulates validation, correction and rejection like the database view", async () => {
    const service = await load();
    const row = (await service.fetchFeedbackOverview()).find((r) => r.analysis_id)!;
    const ids = { feedbackId: row.feedback_id, analysisId: row.analysis_id };

    const validated = await service.submitHumanReview({
      ...ids,
      isExistingReview: false,
      insertPayload: { ...empty, review_status: "validated" },
    });
    expect(validated.decision_status).toBe("validated");
    expect(validated.final_category).toBe(row.ai_category);

    const corrected = await service.submitHumanReview({
      ...ids,
      isExistingReview: true,
      updatePayload: { human_urgency: "low", human_notes: "note" },
    });
    expect(corrected).toMatchObject({ final_urgency: "low", human_notes: "note" });
    expect(corrected.ai_urgency).toBe(row.ai_urgency);

    const rejected = await service.submitHumanReview({
      ...ids,
      isExistingReview: true,
      updatePayload: { review_status: "rejected" },
    });
    expect(rejected).toMatchObject({
      decision_status: "rejected",
      final_category: null,
      final_summary: null,
    });
  });

  it("refuses a decision without analysis and notes over 1,000 characters", async () => {
    const service = await load();
    const rows = await service.fetchFeedbackOverview();
    const failed = rows.find((r) => !r.analysis_id)!;
    await expect(
      service.submitHumanReview({
        feedbackId: failed.feedback_id,
        analysisId: null,
        isExistingReview: false,
      }),
    ).rejects.toThrow("Aucune analyse");
    const row = rows.find((r) => r.analysis_id)!;
    await expect(
      service.submitHumanReview({
        feedbackId: row.feedback_id,
        analysisId: row.analysis_id,
        isExistingReview: false,
        insertPayload: { ...empty, review_status: "validated", human_notes: "x".repeat(1001) },
      }),
    ).rejects.toThrow("1 000");
  });

  it("forgets decisions on reload and never uses the network", async () => {
    const first = await load();
    const row = (await first.fetchFeedbackOverview()).find((r) => r.analysis_id)!;
    await first.submitHumanReview({
      feedbackId: row.feedback_id,
      analysisId: row.analysis_id,
      isExistingReview: false,
      insertPayload: { ...empty, review_status: "validated" },
    });
    const reloaded = await (await load()).fetchFeedbackOverviewById(row.feedback_id);
    expect(reloaded?.decision_status).toBe("suggestion");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
