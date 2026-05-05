import { FileSystemObjectStorage } from "../../../api/src/file-storage.js";
import { createQueue } from "../../../api/src/queue.js";
import { createStore } from "../../../api/src/store.js";
import { loadConfig } from "../../../api/src/config.js";
import { PermanentWorkerError, TransientWorkerError, WorkerError } from "./errors.js";
import { loadModelRuntime } from "./model-runtime.js";

function defaultLogger(record) {
  console.log(JSON.stringify(record));
}

function ensureRequiredHeaders(headers) {
  const required = [
    "schema_version",
    "correlation_id",
    "job_id",
    "batch_id",
    "image_id",
    "task_id",
    "model_key",
    "model_version",
    "retry_count"
  ];

  for (const key of required) {
    if (typeof headers[key] === "undefined" || headers[key] === null || headers[key] === "") {
      throw new PermanentWorkerError("Missing required queue header", {
        header: key
      });
    }
  }
}

function classifyError(error) {
  if (error instanceof WorkerError) {
    return error;
  }

  if (error?.code === "ENOENT" || error?.code === "EACCES" || error?.code === "ETIMEDOUT") {
    return new TransientWorkerError(error.message, {
      code: error.code
    });
  }

  return new PermanentWorkerError(error?.message || "Unknown worker error");
}

export class InferenceWorker {
  constructor({ config, store, queue, objectStorage, logger = defaultLogger }) {
    this.config = config;
    this.store = store;
    this.queue = queue;
    this.objectStorage = objectStorage;
    this.logger = logger;
  }

  log(level, message, extra = {}) {
    this.logger({
      level,
      component: "inference-worker",
      message,
      timestamp: new Date().toISOString(),
      ...extra
    });
  }

  async processOne({ queueType = "main", timeoutMs = 250 } = {}) {
    const delivery = await this.queue.consumeOne({ queueType, timeoutMs });
    if (!delivery) {
      return null;
    }

    const headers = delivery.headers || {};
    ensureRequiredHeaders(headers);
    const correlationId = headers.correlation_id;
    const taskId = headers.task_id;

    const context = await this.store.getTaskExecutionContext(taskId);
    if (!context) {
      await this.queue.ack(delivery);
      this.log("warn", "Skipping queue message for missing task", {
        correlation_id: correlationId,
        task_id: taskId
      });
      return {
        outcome: "skipped_missing_task",
        task_id: taskId
      };
    }

    if (context.task_status === "completed" && context.result) {
      await this.queue.ack(delivery);
      this.log("info", "Skipping duplicate completed task delivery", {
        correlation_id: correlationId,
        task_id: taskId,
        job_id: context.job_id
      });
      return {
        outcome: "duplicate_completed",
        task_id: taskId,
        job_id: context.job_id
      };
    }

    await this.store.applyTaskOutcome(taskId, { status: "started" });

    try {
      const imageBytes = await this.objectStorage.readStorageUri(context.storage_uri);
      const runtime = await loadModelRuntime({
        modelKey: context.model_key,
        modelVersion: context.model_version,
        artifactUri: context.model_artifact_uri,
        taskType: context.model_task_type
      });

      const prediction = await runtime.predict(imageBytes, context);
      await this.store.applyTaskOutcome(taskId, {
        status: "completed",
        predictionLabel: prediction.predictionLabel,
        confidence: prediction.confidence,
        rawOutput: prediction.rawOutput
      });
      await this.queue.ack(delivery);

      this.log("info", "Task completed", {
        correlation_id: correlationId,
        job_id: context.job_id,
        task_id: taskId,
        image_id: context.image_id,
        model_key: context.model_key,
        model_version: context.model_version
      });

      return {
        outcome: "completed",
        task_id: taskId,
        job_id: context.job_id
      };
    } catch (error) {
      const workerError = classifyError(error);
      const retryResult = await this.queue.rejectWithPolicy(delivery, {
        retryable: workerError.transient,
        reason: workerError.message
      });

      if (retryResult.outcome === "retry") {
        await this.store.markTaskRetryQueued(taskId, retryResult.retry_count);
        this.log("warn", "Task scheduled for retry", {
          correlation_id: correlationId,
          job_id: context.job_id,
          task_id: taskId,
          image_id: context.image_id,
          retry_count: retryResult.retry_count,
          model_key: context.model_key,
          error: workerError.message
        });
        return {
          outcome: "retry",
          task_id: taskId,
          retry_count: retryResult.retry_count
        };
      }

      await this.store.applyTaskOutcome(taskId, { status: "failed" });
      this.log("error", "Task failed", {
        correlation_id: correlationId,
        job_id: context.job_id,
        task_id: taskId,
        image_id: context.image_id,
        model_key: context.model_key,
        model_version: context.model_version,
        error: workerError.message,
        transient: workerError.transient
      });
      return {
        outcome: "failed",
        task_id: taskId,
        job_id: context.job_id
      };
    }
  }

  async close() {
    await this.queue.close();
    if (this.store?.pool) {
      await this.store.pool.end();
    }
  }
}

export async function createInferenceWorker(config = loadConfig()) {
  const store = await createStore(config);
  const queue = await createQueue(config, store);
  const objectStorage = new FileSystemObjectStorage(config.storageRoot);
  return new InferenceWorker({
    config,
    store,
    queue,
    objectStorage
  });
}
