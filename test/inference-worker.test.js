import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";
import { fileURLToPath } from "node:url";
import { runMigrations, runSeeds } from "../Backend/db/migration-runner.js";
import { FileSystemObjectStorage } from "../Backend/api/src/file-storage.js";
import { InferenceWorker } from "../Backend/workers/inference/src/worker.js";
import { startTestServer, postJson, uploadOneImage } from "./helpers/server-test-utils.js";

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const rabbitmqUrl = process.env.RABBITMQ_URL || "";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "db", "migrations");
const seedsDir = path.join(repoRoot, "db", "seeds");

async function createJob(server, filename = "sample.png") {
  const upload = await uploadOneImage(server.baseUrl, filename);
  const uploadBody = await upload.json();
  const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
    upload_batch_id: uploadBody.data.upload_batch_id,
    model_key: "histopath-v1"
  });
  const jobBody = await job.json();
  assert.equal(job.status, 201);
  return jobBody.data.job_id;
}

test("inference worker processes happy path and ignores duplicate completion", async () => {
  const server = await startTestServer();
  const worker = new InferenceWorker({
    config: server.config,
    store: server.store,
    queue: server.queue,
    objectStorage: new FileSystemObjectStorage(server.config.storageRoot),
    logger: () => {}
  });

  try {
    const jobId = await createJob(server);

    const firstRun = await worker.processOne({ timeoutMs: 50 });
    assert.equal(firstRun.outcome, "completed");

    const results = await server.store.getPredictionResults(jobId);
    assert.equal(results.status, "completed");
    assert.equal(results.results[0].status, "completed");
    assert.ok(results.results[0].prediction_label);

    const taskId = results.results[0].task_id;
    const context = await server.store.getTaskExecutionContext(taskId);
    server.queue.queues.main.push({
      eventId: `dup_${taskId}`,
      queueType: "main",
      routingKey: server.config.queue.mainRoutingKey,
      body: {
        event: "prediction.task.created",
        payload: {
          task_id: taskId,
          job_id: context.job_id,
          batch_id: context.batch_id,
          image_id: context.image_id,
          model_key: context.model_key,
          model_version: context.model_version,
          storage_uri: context.storage_uri
        },
        meta: {
          schema_version: "1.0.0",
          correlation_id: "dup-correlation",
          timestamp: new Date().toISOString()
        }
      },
      headers: {
        schema_version: "1.0.0",
        correlation_id: "dup-correlation",
        job_id: context.job_id,
        batch_id: context.batch_id,
        image_id: context.image_id,
        task_id: taskId,
        model_key: context.model_key,
        model_version: context.model_version,
        retry_count: context.retry_count
      }
    });

    const duplicateRun = await worker.processOne({ timeoutMs: 50 });
    assert.equal(duplicateRun.outcome, "duplicate_completed");
  } finally {
    await server.close();
  }
});

test("inference worker routes storage read failures to retry queue", async () => {
  const server = await startTestServer();
  const worker = new InferenceWorker({
    config: server.config,
    store: server.store,
    queue: server.queue,
    objectStorage: new FileSystemObjectStorage(server.config.storageRoot),
    logger: () => {}
  });

  try {
    const jobId = await createJob(server, "missing.png");
    const resultsBefore = await server.store.getPredictionResults(jobId);
    const taskContext = await server.store.getTaskExecutionContext(resultsBefore.results[0].task_id);
    const absolutePath = new FileSystemObjectStorage(server.config.storageRoot).resolveStorageUri(taskContext.storage_uri);
    await fs.unlink(absolutePath);

    const run = await worker.processOne({ timeoutMs: 50 });
    assert.equal(run.outcome, "retry");

    const after = await server.store.getTaskExecutionContext(taskContext.task_id);
    assert.equal(after.task_status, "queued");
    assert.equal(after.retry_count, 1);
    assert.equal(server.queue.queues.retry.length, 1);
  } finally {
    await server.close();
  }
});

test("inference worker dead-letters invalid model artifacts and marks task failed", { skip: !databaseUrl || !rabbitmqUrl }, async () => {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await runMigrations(client, migrationsDir);
    await runSeeds(client, seedsDir);
    await client.query(
      `update model_versions set artifact_uri = 'invalid://broken-model' where model_key = 'histopath-v1' and version = '1.0.0'`
    );
  } finally {
    await client.end();
  }

  const server = await startTestServer({
    usePostgres: true,
    envOverrides: {
      STORE_DRIVER: "postgres",
      DATABASE_URL: databaseUrl,
      QUEUE_DRIVER: "rabbitmq",
      RABBITMQ_URL: rabbitmqUrl,
      QUEUE_RETRY_DELAY_MS: "100"
    }
  });
  const worker = new InferenceWorker({
    config: server.config,
    store: server.store,
    queue: server.queue,
    objectStorage: new FileSystemObjectStorage(server.config.storageRoot),
    logger: () => {}
  });

  try {
    await server.queue.purgeAll();
    const jobId = await createJob(server, "broken.png");
    const run = await worker.processOne({ timeoutMs: 2000 });
    assert.equal(run.outcome, "failed");

    const results = await server.store.getPredictionResults(jobId);
    assert.equal(results.status, "failed");

    const dlqDelivery = await server.queue.consumeOne({ queueType: "dlq", timeoutMs: 2000 });
    assert.ok(dlqDelivery);
    assert.equal(dlqDelivery.headers.job_id, jobId);
  } finally {
    await server.close();
  }
});
