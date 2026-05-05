import test from "node:test";
import assert from "node:assert/strict";
import {
  buildModelOptionValue,
  buildSessionBadge,
  canSubmitPrediction,
  isTerminalStatus,
  parseModelOptionValue,
  renderAdminJobsMarkup,
  renderResultsMarkup
} from "../Frontend/web/public/ui-helpers.js";

test("web ui helpers identify terminal status and submit readiness", () => {
  assert.equal(isTerminalStatus("completed"), true);
  assert.equal(isTerminalStatus("partial_failed"), true);
  assert.equal(isTerminalStatus("processing"), false);

  assert.equal(
    canSubmitPrediction({
      uploadBatchId: "batch_01",
      selectedModelValue: "histopath-v1@@1.0.0",
      isSubmittingJob: false
    }),
    true
  );

  assert.equal(
    canSubmitPrediction({
      uploadBatchId: "",
      selectedModelValue: "histopath-v1@@1.0.0",
      isSubmittingJob: false
    }),
    false
  );
});

test("web ui helpers map model values and session badges", () => {
  const optionValue = buildModelOptionValue({
    model_key: "histopath-v1",
    version: "1.0.0"
  });
  assert.equal(optionValue, "histopath-v1@@1.0.0");

  assert.deepEqual(parseModelOptionValue(optionValue), {
    model_key: "histopath-v1",
    model_version: "1.0.0"
  });

  const badge = buildSessionBadge({
    authenticated: true,
    authMode: "dev",
    name: "Local Developer",
    role: "admin"
  });
  assert.equal(badge.label, "Dev Mode Session");
  assert.match(badge.description, /Local Developer/);
});

test("web ui helpers render result and admin markup", () => {
  const resultMarkup = renderResultsMarkup({
    results: [
      {
        image_id: "img_01",
        task_id: "task_01",
        prediction_label: "positive",
        confidence: 0.98123,
        status: "completed",
        model_key: "histopath-v1",
        model_version: "1.0.0",
        raw_output: { score: 0.98 }
      }
    ]
  });
  assert.match(resultMarkup, /positive/);
  assert.match(resultMarkup, /0\.98123/);

  const adminMarkup = renderAdminJobsMarkup([
    {
      job_id: "job_01",
      model_key: "histopath-v1",
      model_version: "1.0.0",
      status: "failed",
      completed_images: 0,
      failed_images: 1,
      total_images: 1
    }
  ]);
  assert.match(adminMarkup, /Retry Job/);
  assert.match(adminMarkup, /job_01/);
});
