import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "pg";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations, runSeeds } from "../Backend/db/migration-runner.js";
import { startTestServer, postJson, uploadOneImage } from "./helpers/server-test-utils.js";

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "";
const rabbitmqUrl = process.env.RABBITMQ_URL || "";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "db", "migrations");
const seedsDir = path.join(repoRoot, "db", "seeds");

test("rabbitmq queue publishes, retries, dead-letters, and reprocesses messages", {
  skip: !databaseUrl || !rabbitmqUrl
}, async () => {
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
      DATABASE_URL: databaseUrl,
      QUEUE_DRIVER: "rabbitmq",
      RABBITMQ_URL: rabbitmqUrl,
      QUEUE_RETRY_DELAY_MS: "100"
    }
  });

  try {
    await server.queue.purgeAll();

    const upload = await uploadOneImage(server.baseUrl);
    const uploadBody = await upload.json();
    const job = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody = await job.json();
    assert.equal(job.status, 201);

    const mainDelivery = await server.queue.consumeOne({ queueType: "main", timeoutMs: 2000 });
    assert.ok(mainDelivery);
    assert.equal(mainDelivery.headers.job_id, jobBody.data.job_id);
    assert.equal(mainDelivery.headers.retry_count, 0);

    const retryOutcome = await server.queue.rejectWithPolicy(mainDelivery, {
      retryable: true,
      reason: "transient failure"
    });
    assert.equal(retryOutcome.outcome, "retry");

    const retriedDelivery = await server.queue.consumeOne({ queueType: "main", timeoutMs: 3000 });
    assert.ok(retriedDelivery);
    assert.equal(retriedDelivery.headers.retry_count, 1);

    const dlqOutcome = await server.queue.rejectWithPolicy(retriedDelivery, {
      retryable: false,
      reason: "permanent failure"
    });
    assert.equal(dlqOutcome.outcome, "dlq");

    const dlqDelivery = await server.queue.consumeOne({ queueType: "dlq", timeoutMs: 2000 });
    assert.ok(dlqDelivery);
    assert.equal(dlqDelivery.headers.failure_reason, "permanent failure");

    await server.queue.purgeAll();

    const upload2 = await uploadOneImage(server.baseUrl, "retry.png");
    const uploadBody2 = await upload2.json();
    const job2 = await postJson(server.baseUrl, "/api/v1/predictions/jobs", {
      upload_batch_id: uploadBody2.data.upload_batch_id,
      model_key: "histopath-v1"
    });
    const jobBody2 = await job2.json();
    assert.equal(job2.status, 201);

    const mainDelivery2 = await server.queue.consumeOne({ queueType: "main", timeoutMs: 2000 });
    assert.ok(mainDelivery2);
    await server.queue.rejectWithPolicy(mainDelivery2, {
      retryable: false,
      reason: "send to dlq"
    });

    const reprocessedCount = await server.queue.reprocessDlqMessages({
      limit: 10,
      initiatedBySub: "operator-1",
      initiatedByRole: "operator",
      reason: "manual reprocess"
    });
    assert.equal(reprocessedCount, 1);

    const reprocessedDelivery = await server.queue.consumeOne({ queueType: "main", timeoutMs: 2000 });
    assert.ok(reprocessedDelivery);
    assert.equal(reprocessedDelivery.headers.reprocessed_by_role, "operator");
    assert.equal(reprocessedDelivery.headers.job_id, jobBody2.data.job_id);
  } finally {
    await server.close();
  }
});
