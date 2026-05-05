import test from "node:test";
import assert from "node:assert/strict";
import { patchJson, postJson, startTestServer, uploadImages, uploadOneImage } from "./helpers/server-test-utils.js";

test("file store server exposes ready, models, and uploads", async () => {
  const server = await startTestServer();
  try {
    const ready = await fetch(`${server.baseUrl}/api/v1/ready`);
    const readyBody = await ready.json();
    assert.equal(ready.status, 200);
    assert.equal(readyBody.data.store_driver, "file");

    const models = await fetch(`${server.baseUrl}/api/v1/models`);
    const modelsBody = await models.json();
    assert.equal(models.status, 200);
    assert.equal(modelsBody.data[0].model_key, "histopath-v1");

    const upload = await uploadOneImage(server.baseUrl);
    const uploadBody = await upload.json();
    assert.equal(upload.status, 201);
    assert.ok(uploadBody.data.upload_batch_id);

    const batch = await fetch(`${server.baseUrl}/api/v1/uploads/${uploadBody.data.upload_batch_id}`);
    const batchBody = await batch.json();
    assert.equal(batch.status, 200);
    assert.equal(batchBody.data.files.length, 1);

    const image = await fetch(
      `${server.baseUrl}/api/v1/uploads/images/${uploadBody.data.files[0].image_id}/content`
    );
    assert.equal(image.status, 200);
    assert.equal(image.headers.get("content-type"), "image/png");

    const job = await postJson(`${server.baseUrl}`, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);
    assert.ok(jobBody.data.job_id);
  } finally {
    await server.close();
  }
});

test("file store lists accessible prediction jobs for current principal", async () => {
  const server = await startTestServer();
  try {
    const upload = await uploadOneImage(server.baseUrl);
    const uploadBody = await upload.json();

    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();

    const jobsResponse = await fetch(`${server.baseUrl}/api/v1/predictions/jobs`);
    const jobsBody = await jobsResponse.json();
    assert.equal(jobsResponse.status, 200);
    assert.equal(jobsBody.data.length, 1);
    assert.equal(jobsBody.data[0].job_id, jobBody.data.job_id);
  } finally {
    await server.close();
  }
});

test("file store prediction endpoints aggregate status and return results", async () => {
  const server = await startTestServer();
  try {
    const upload = await uploadImages(server.baseUrl, [
      { filename: "sample-a.png", mimeType: "image/png" },
      { filename: "sample-b.jpg", mimeType: "image/jpeg" }
    ]);
    const uploadBody = await upload.json();

    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);

    const initialResults = await server.store.getPredictionResults(jobBody.data.job_id);
    const [firstTask, secondTask] = initialResults.results;
    await server.store.applyTaskOutcome(firstTask.task_id, {
      status: "completed",
      predictionLabel: "positive",
      confidence: 0.98,
      rawOutput: { score: 0.98 }
    });
    await server.store.applyTaskOutcome(secondTask.task_id, {
      status: "failed"
    });

    const statusResponse = await fetch(`${server.baseUrl}/api/v1/predictions/jobs/${jobBody.data.job_id}`);
    const statusBody = await statusResponse.json();
    assert.equal(statusResponse.status, 200);
    assert.equal(statusBody.data.status, "partial_failed");
    assert.equal(statusBody.data.total_images, 2);
    assert.equal(statusBody.data.completed_images, 1);
    assert.equal(statusBody.data.failed_images, 1);
    assert.equal(statusBody.data.pending_images, 0);

    const resultsResponse = await fetch(`${server.baseUrl}/api/v1/predictions/jobs/${jobBody.data.job_id}/results`);
    const resultsBody = await resultsResponse.json();
    assert.equal(resultsResponse.status, 200);
    assert.equal(resultsBody.data.summary.completed_images, 1);
    assert.equal(resultsBody.data.summary.failed_images, 1);
    assert.equal(resultsBody.data.results[0].prediction_label, "positive");
    assert.equal(resultsBody.data.results[0].confidence, 0.98);
    assert.equal(resultsBody.data.results[1].status, "failed");
  } finally {
    await server.close();
  }
});

test("file store rejects inactive models for new prediction jobs", async () => {
  const server = await startTestServer();
  try {
    const deactivate = await patchJson(server.baseUrl, "/api/v1/admin/models/histopath-v1", {
      status: "inactive"
    });
    assert.equal(deactivate.status, 200);

    const upload = await uploadOneImage(server.baseUrl);
    const uploadBody = await upload.json();

    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 409);
    assert.equal(jobBody.error.code, "E_MODEL_INACTIVE");
  } finally {
    await server.close();
  }
});

test("file store admin retry endpoint enforces operator or admin role", async () => {
  const server = await startTestServer({
    envOverrides: {
      DEV_USER_ROLE: "end_user"
    }
  });

  try {
    const retry = await postJson(server.baseUrl, "/api/v1/admin/predictions/jobs/job_missing/retry", {
      reason: "manual retry"
    });
    const retryBody = await retry.json();
    assert.equal(retry.status, 403);
    assert.equal(retryBody.error.code, "E_FORBIDDEN");
  } finally {
    await server.close();
  }
});
