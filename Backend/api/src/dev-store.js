import fs from "node:fs/promises";
import path from "node:path";

function createInitialState() {
  return {
    upload_batches: {},
    uploaded_images: {},
    prediction_jobs: {},
    prediction_tasks: {},
    prediction_results: {},
    job_events: [],
    models: {
      "histopath-v1": {
        model_key: "histopath-v1",
        display_name: "Histopath Model v1",
        status: "active",
        task_type: "classification",
        created_at: new Date().toISOString()
      }
    },
    model_versions: {
      "histopath-v1:1.0.0": {
        model_key: "histopath-v1",
        version: "1.0.0",
        artifact_uri: null,
        is_default: true,
        created_at: new Date().toISOString()
      }
    }
  };
}

function normalizeState(raw) {
  const initialState = createInitialState();
  const state = {
    ...initialState,
    ...raw,
    upload_batches: raw.upload_batches || {},
    uploaded_images: raw.uploaded_images || {},
    prediction_jobs: raw.prediction_jobs || {},
    prediction_tasks: raw.prediction_tasks || {},
    prediction_results: raw.prediction_results || {},
    job_events: Array.isArray(raw.job_events) ? raw.job_events : [],
    models: raw.models || initialState.models,
    model_versions: raw.model_versions || initialState.model_versions
  };

  if (Object.keys(state.model_versions).length === 0) {
    for (const model of Object.values(state.models)) {
      if (model.version) {
        state.model_versions[`${model.model_key}:${model.version}`] = {
          model_key: model.model_key,
          version: model.version,
          artifact_uri: null,
          is_default: true,
          created_at: model.created_at || new Date().toISOString()
        };
      }
    }
  }

  return state;
}

function summarizeTasks(tasks, storedStatus) {
  const totalImages = tasks.length;
  const completedImages = tasks.filter((task) => task.status === "completed").length;
  const failedImages = tasks.filter((task) => task.status === "failed").length;
  const startedImages = tasks.filter((task) => task.status === "started").length;
  const queuedImages = tasks.filter((task) => task.status === "queued").length;
  const pendingImages = queuedImages + startedImages;

  let status = storedStatus;
  if (totalImages === 0) {
    status = storedStatus;
  } else if (completedImages === totalImages) {
    status = "completed";
  } else if (failedImages === totalImages) {
    status = "failed";
  } else if (failedImages > 0 && completedImages + failedImages === totalImages) {
    status = "partial_failed";
  } else if (queuedImages === totalImages) {
    status = "queued";
  } else if (startedImages > 0 || completedImages > 0 || failedImages > 0) {
    status = "processing";
  }

  return {
    status,
    total_images: totalImages,
    completed_images: completedImages,
    failed_images: failedImages,
    pending_images: pendingImages
  };
}

function hydrateJob(state, job) {
  if (!job) return null;
  const tasks = Object.values(state.prediction_tasks).filter((task) => task.job_id === job.job_id);
  return {
    ...job,
    ...summarizeTasks(tasks, job.status)
  };
}

async function ensureStoreFile(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, JSON.stringify(createInitialState(), null, 2), "utf8");
  }
}

export class DevStore {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async healthCheck() {
    await ensureStoreFile(this.filePath);
    return {
      driver: "file",
      status: "ok"
    };
  }

  async load() {
    await ensureStoreFile(this.filePath);
    const raw = await fs.readFile(this.filePath, "utf8");
    return normalizeState(JSON.parse(raw));
  }

  async save(state) {
    await ensureStoreFile(this.filePath);
    await fs.writeFile(this.filePath, JSON.stringify(state, null, 2), "utf8");
  }

  async createUploadBatch(batchRecord, imageRecords) {
    const state = await this.load();
    state.upload_batches[batchRecord.batch_id] = batchRecord;
    for (const imageRecord of imageRecords) {
      state.uploaded_images[imageRecord.image_id] = imageRecord;
    }
    await this.save(state);
    return batchRecord;
  }

  async getUploadBatch(batchId) {
    const state = await this.load();
    const batch = state.upload_batches[batchId];
    if (!batch) return null;
    const files = Object.values(state.uploaded_images).filter((image) => image.batch_id === batchId);
    return {
      ...batch,
      files
    };
  }

  async listActiveModels() {
    const state = await this.load();
    return Object.values(state.models)
      .filter((model) => model.status === "active")
      .flatMap((model) => {
        const versions = Object.values(state.model_versions)
          .filter((candidate) => candidate.model_key === model.model_key)
          .sort((left, right) => right.version.localeCompare(left.version));

        if (versions.length === 0) {
          return [
            {
              model_key: model.model_key,
              display_name: model.display_name,
              version: null,
              status: model.status,
              task_type: model.task_type
            }
          ];
        }

        return versions.map((candidate) => ({
          model_key: model.model_key,
          display_name: model.display_name,
          version: candidate.version || null,
          status: model.status,
          task_type: model.task_type
        }));
      });
  }

  async listModels() {
    const state = await this.load();
    return Object.values(state.models)
      .flatMap((model) => {
        const versions = Object.values(state.model_versions)
          .filter((candidate) => candidate.model_key === model.model_key)
          .sort((left, right) => right.version.localeCompare(left.version));

        if (versions.length === 0) {
          return [
            {
              model_key: model.model_key,
              display_name: model.display_name,
              version: null,
              status: model.status,
              task_type: model.task_type
            }
          ];
        }

        return versions.map((candidate) => ({
          model_key: model.model_key,
          display_name: model.display_name,
          version: candidate.version || null,
          status: model.status,
          task_type: model.task_type
        }));
      })
      .sort(
        (left, right) =>
          left.model_key.localeCompare(right.model_key) ||
          (right.version || "").localeCompare(left.version || "")
      );
  }

  async getModelSelection(modelKey, requestedVersion) {
    const state = await this.load();
    const model = state.models[modelKey];
    if (!model) return null;

    const versionRecord = requestedVersion
      ? state.model_versions[`${modelKey}:${requestedVersion}`]
      : Object.values(state.model_versions).find(
          (candidate) => candidate.model_key === modelKey && candidate.is_default
        );

    if (!versionRecord) return null;

    return {
      model_key: model.model_key,
      display_name: model.display_name,
      task_type: model.task_type,
      status: model.status,
      version: versionRecord.version,
      artifact_uri: versionRecord.artifact_uri || null,
      is_default: versionRecord.is_default
    };
  }

  async createPredictionJob(jobRecord, taskRecords, eventRecords) {
    const state = await this.load();
    state.prediction_jobs[jobRecord.job_id] = jobRecord;
    for (const task of taskRecords) {
      state.prediction_tasks[task.task_id] = task;
    }
    state.job_events.push(
      ...eventRecords.map((eventRecord) => ({
        published_at: null,
        ...eventRecord
      }))
    );
    await this.save(state);
    return jobRecord;
  }

  async getPredictionJob(jobId) {
    const state = await this.load();
    return hydrateJob(state, state.prediction_jobs[jobId]);
  }

  async getPredictionResults(jobId) {
    const state = await this.load();
    const job = hydrateJob(state, state.prediction_jobs[jobId]);
    if (!job) return null;

    const tasks = Object.values(state.prediction_tasks).filter((task) => task.job_id === jobId);
    const results = tasks.map((task) => {
      const result = state.prediction_results[task.task_id] || {};
      return {
        image_id: task.image_id,
        task_id: task.task_id,
        prediction_label: result.prediction_label ?? null,
        confidence: result.confidence ?? null,
        status: task.status,
        model_key: job.model_key,
        model_version: job.model_version,
        raw_output: result.raw_output ?? null
      };
    });

    return {
      job_id: job.job_id,
      status: job.status,
      summary: {
        total_images: job.total_images,
        completed_images: job.completed_images,
        failed_images: job.failed_images
      },
      results
    };
  }

  async listPredictionJobs({ status } = {}) {
    const state = await this.load();
    const jobs = Object.values(state.prediction_jobs)
      .map((job) => hydrateJob(state, job))
      .filter(Boolean);

    return status ? jobs.filter((job) => job.status === status) : jobs;
  }

  async listAccessiblePredictionJobs(principal, { status } = {}) {
    const state = await this.load();
    const isElevated = ["operator", "admin"].includes(principal.role);
    const jobs = Object.values(state.prediction_jobs)
      .filter((job) => isElevated || job.submitted_by === principal.sub)
      .map((job) => hydrateJob(state, job))
      .filter(Boolean);

    return status ? jobs.filter((job) => job.status === status) : jobs;
  }

  async getUploadedImage(imageId) {
    const state = await this.load();
    const image = state.uploaded_images[imageId];
    if (!image) return null;

    const batch = state.upload_batches[image.batch_id];
    return {
      ...image,
      uploaded_by: batch?.uploaded_by || null,
      uploaded_by_role: batch?.uploaded_by_role || null
    };
  }

  async getTaskExecutionContext(taskId) {
    const state = await this.load();
    const task = state.prediction_tasks[taskId];
    if (!task) return null;

    const job = state.prediction_jobs[task.job_id];
    const image = state.uploaded_images[task.image_id];
    const modelVersion =
      state.model_versions[`${job.model_key}:${job.model_version}`] ||
      Object.values(state.model_versions).find(
        (candidate) => candidate.model_key === job.model_key && candidate.version === job.model_version
      ) ||
      null;
    const result = state.prediction_results[taskId] || null;

    return {
      task_id: task.task_id,
      task_status: task.status,
      retry_count: task.retry_count,
      job_id: job.job_id,
      batch_id: job.batch_id,
      image_id: task.image_id,
      storage_uri: image?.storage_uri || null,
      mime_type: image?.mime_type || null,
      model_key: job.model_key,
      model_version: job.model_version,
      model_task_type: state.models[job.model_key]?.task_type || null,
      model_artifact_uri: modelVersion?.artifact_uri || null,
      result
    };
  }

  async listPendingJobEvents({ jobId, limit = 100 } = {}) {
    const state = await this.load();
    return state.job_events
      .filter((eventRecord) => eventRecord.published_at === null || typeof eventRecord.published_at === "undefined")
      .filter((eventRecord) => !jobId || eventRecord.job_id === jobId)
      .slice(0, limit);
  }

  async markJobEventsPublished(eventIds, publishedAt) {
    const state = await this.load();
    const eventIdSet = new Set(eventIds);
    for (const eventRecord of state.job_events) {
      if (eventIdSet.has(eventRecord.event_id)) {
        eventRecord.published_at = publishedAt;
      }
    }
    await this.save(state);
  }

  async markTaskRetryQueued(taskId, nextRetryCount) {
    const state = await this.load();
    const task = state.prediction_tasks[taskId];
    if (!task) {
      throw new Error(`Unknown task_id: ${taskId}`);
    }

    task.status = "queued";
    task.retry_count = nextRetryCount;
    task.started_at = null;
    task.completed_at = null;

    const job = state.prediction_jobs[task.job_id];
    const summary = summarizeTasks(
      Object.values(state.prediction_tasks).filter((candidate) => candidate.job_id === job.job_id),
      job.status
    );
    job.status = summary.status;
    job.updated_at = new Date().toISOString();
    await this.save(state);
  }

  async retryPredictionJob(jobId, retryContext) {
    const state = await this.load();
    const job = state.prediction_jobs[jobId];
    if (!job) return null;

    const failedTasks = Object.values(state.prediction_tasks).filter(
      (task) => task.job_id === jobId && task.status === "failed"
    );
    if (failedTasks.length === 0) {
      return {
        job_id: jobId,
        status: job.status,
        retried_tasks: 0,
        retried_at: new Date().toISOString()
      };
    }

    const retriedAt = new Date().toISOString();
    for (const task of failedTasks) {
      task.status = "queued";
      task.retry_count += 1;
      task.started_at = null;
      task.completed_at = null;

      const image = state.uploaded_images[task.image_id];
      state.job_events.push({
        event_id: `evt_retry_${task.task_id}_${task.retry_count}`,
        event_type: "prediction.task.created",
        job_id: job.job_id,
        batch_id: job.batch_id,
        task_id: task.task_id,
        image_id: task.image_id,
        headers: {
          schema_version: "1.0.0",
          correlation_id: retryContext.correlationId,
          job_id: job.job_id,
          batch_id: job.batch_id,
          image_id: task.image_id,
          task_id: task.task_id,
          model_key: job.model_key,
          model_version: job.model_version,
          retry_count: task.retry_count,
          initiated_by_sub: retryContext.retriedBySub,
          initiated_by_role: retryContext.retriedByRole
        },
        payload: {
          task_id: task.task_id,
          job_id: job.job_id,
          batch_id: job.batch_id,
          image_id: task.image_id,
          model_key: job.model_key,
          model_version: job.model_version,
          storage_uri: image?.storage_uri || null,
          retry_reason: retryContext.reason
        },
        created_at: retriedAt,
        published_at: null
      });
    }

    job.status = "queued";
    job.updated_at = retriedAt;
    await this.save(state);

    return {
      job_id: job.job_id,
      status: job.status,
      retried_tasks: failedTasks.length,
      retried_at: retriedAt
    };
  }

  async updateModelStatus(modelKey, status) {
    const state = await this.load();
    const model = state.models[modelKey];
    if (!model) return null;

    model.status = status;
    await this.save(state);

    const defaultVersion =
      Object.values(state.model_versions).find(
        (candidate) => candidate.model_key === modelKey && candidate.is_default
      )?.version || null;

    return {
      model_key: model.model_key,
      display_name: model.display_name,
      version: defaultVersion,
      status: model.status,
      task_type: model.task_type
    };
  }

  async applyTaskOutcome(taskId, outcome) {
    const state = await this.load();
    const task = state.prediction_tasks[taskId];
    if (!task) {
      throw new Error(`Unknown task_id: ${taskId}`);
    }

    const job = state.prediction_jobs[task.job_id];
    const now = new Date().toISOString();

    if (outcome.status === "completed") {
      task.status = "completed";
      task.started_at = task.started_at || now;
      task.completed_at = now;
      state.prediction_results[task.task_id] = {
        task_id: task.task_id,
        job_id: job.job_id,
        image_id: task.image_id,
        prediction_label: outcome.predictionLabel ?? null,
        confidence: outcome.confidence ?? null,
        raw_output: outcome.rawOutput ?? null,
        created_at: now
      };
    } else if (outcome.status === "failed") {
      task.status = "failed";
      task.started_at = task.started_at || now;
      task.completed_at = now;
    } else if (outcome.status === "started") {
      task.status = "started";
      task.started_at = now;
      task.completed_at = null;
    } else {
      throw new Error(`Unsupported task outcome status: ${outcome.status}`);
    }

    const summary = summarizeTasks(
      Object.values(state.prediction_tasks).filter((candidate) => candidate.job_id === job.job_id),
      job.status
    );
    job.status = summary.status;
    job.updated_at = now;
    await this.save(state);
  }
}
