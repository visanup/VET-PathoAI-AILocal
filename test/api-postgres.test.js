import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "pg";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAppliedMigrations, runMigrations, runSeeds } from "../Backend/db/migration-runner.js";
import { postJson, startTestServer, uploadImages, uploadOneImage } from "./helpers/server-test-utils.js";

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "db", "migrations");
const seedsDir = path.join(repoRoot, "db", "seeds");

test("postgres store migrations are tracked and endpoints work", { skip: !databaseUrl }, async () => {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await runMigrations(client, migrationsDir);
    await runSeeds(client, seedsDir);
    const applied = await getAppliedMigrations(client);
    assert.ok(applied.length >= 1);
  } finally {
    await client.end();
  }

  const server = await startTestServer({
    usePostgres: true,
    envOverrides: {
      STORE_DRIVER: "postgres",
      DATABASE_URL: databaseUrl
    }
  });

  try {
    const ready = await fetch(`${server.baseUrl}/api/v1/ready`);
    const readyBody = await ready.json();
    assert.equal(ready.status, 200);
    assert.equal(readyBody.data.store_driver, "postgres");

    const models = await fetch(`${server.baseUrl}/api/v1/models`);
    const modelsBody = await models.json();
    assert.equal(models.status, 200);
    assert.equal(modelsBody.data[0].model_key, "histopath-v1");

    const upload = await uploadOneImage(server.baseUrl);
    const uploadBody = await upload.json();
    assert.equal(upload.status, 201);
    assert.ok(uploadBody.data.upload_batch_id);

    const image = await fetch(
      `${server.baseUrl}/api/v1/uploads/images/${uploadBody.data.files[0].image_id}/content`
    );
    assert.equal(image.status, 200);
    assert.equal(image.headers.get("content-type"), "image/png");

    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);
    assert.equal(jobBody.data.status, "queued");
  } finally {
    await server.close();
  }
});

test("postgres prediction flow returns aggregated status, results, and admin retry", { skip: !databaseUrl }, async () => {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await runMigrations(client, migrationsDir);
    await runSeeds(client, seedsDir);
  } finally {
    await client.end();
  }

  const server = await startTestServer({
    usePostgres: true,
    envOverrides: {
      STORE_DRIVER: "postgres",
      DATABASE_URL: databaseUrl
    }
  });

  try {
    const upload = await uploadImages(server.baseUrl, [
      { filename: "pg-a.png", mimeType: "image/png" },
      { filename: "pg-b.jpg", mimeType: "image/jpeg" }
    ]);
    const uploadBody = await upload.json();

    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1",
      model_version: "1.0.0"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);

    const initialResults = await server.store.getPredictionResults(jobBody.data.job_id);
    const [firstTask, secondTask] = initialResults.results;
    await server.store.applyTaskOutcome(firstTask.task_id, {
      status: "completed",
      predictionLabel: "negative",
      confidence: 0.73,
      rawOutput: { score: 0.73 }
    });
    await server.store.applyTaskOutcome(secondTask.task_id, {
      status: "failed"
    });

    const statusResponse = await fetch(`${server.baseUrl}/api/v1/predictions/jobs/${jobBody.data.job_id}`);
    const statusBody = await statusResponse.json();
    assert.equal(statusResponse.status, 200);
    assert.equal(statusBody.data.status, "partial_failed");
    assert.equal(statusBody.data.completed_images, 1);
    assert.equal(statusBody.data.failed_images, 1);

    const resultsResponse = await fetch(`${server.baseUrl}/api/v1/predictions/jobs/${jobBody.data.job_id}/results`);
    const resultsBody = await resultsResponse.json();
    assert.equal(resultsResponse.status, 200);
    assert.equal(resultsBody.data.results[0].prediction_label, "negative");
    assert.equal(resultsBody.data.results[1].status, "failed");

    const failedJobs = await fetch(`${server.baseUrl}/api/v1/admin/jobs?status=partial_failed`);
    const failedJobsBody = await failedJobs.json();
    assert.equal(failedJobs.status, 200);
    assert.equal(failedJobsBody.data[0].job_id, jobBody.data.job_id);

    const accessibleJobs = await fetch(`${server.baseUrl}/api/v1/predictions/jobs`);
    const accessibleJobsBody = await accessibleJobs.json();
    assert.equal(accessibleJobs.status, 200);
    assert.equal(accessibleJobsBody.data[0].job_id, jobBody.data.job_id);

    const retry = await postJson(server.baseUrl, `/api/v1/admin/predictions/jobs/${jobBody.data.job_id}/retry`, {
      reason: "manual retry by operator"
    });
    const retryBody = await retry.json();
    assert.equal(retry.status, 200);
    assert.equal(retryBody.data.retried_tasks, 1);
    assert.equal(retryBody.data.status, "queued");
  } finally {
    await server.close();
  }
});
