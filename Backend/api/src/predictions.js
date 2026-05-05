import { HttpError, badRequest, forbidden } from "./errors.js";
import { makeId } from "./ids.js";

const elevatedRoles = new Set(["operator", "admin"]);
const modelStatuses = new Set(["active", "inactive", "deprecated"]);

function isElevatedRole(role) {
  return elevatedRoles.has(role);
}

function requireObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw badRequest("E_INVALID_INPUT", "Request body must be a JSON object");
  }
}

function requireString(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw badRequest("E_INVALID_INPUT", `${field} is required`, { field });
  }
  return value.trim();
}

function assertJobAccess(job, principal) {
  if (!job) {
    throw new HttpError(404, "E_JOB_NOT_FOUND", "Prediction job not found");
  }
  if (job.submitted_by !== principal.sub && !isElevatedRole(principal.role)) {
    throw forbidden("Prediction job is not accessible to this principal");
  }
}

export function requireRole(principal, allowedRoles) {
  if (!allowedRoles.includes(principal.role)) {
    throw forbidden("Principal does not have access to this endpoint");
  }
}

export async function createPredictionJob(input, principal, store, correlationId) {
  requireObject(input);

  const uploadBatchId = requireString(input.upload_batch_id, "upload_batch_id");
  const modelKey = requireString(input.model_key, "model_key");
  const requestedVersion =
    typeof input.model_version === "undefined" ? undefined : requireString(input.model_version, "model_version");

  const batch = await store.getUploadBatch(uploadBatchId);
  if (!batch) {
    throw new HttpError(404, "E_INVALID_INPUT", "Upload batch not found", {
      upload_batch_id: uploadBatchId
    });
  }
  if (batch.uploaded_by !== principal.sub && !isElevatedRole(principal.role)) {
    throw forbidden("Upload batch is not accessible to this principal");
  }

  const model = await store.getModelSelection(modelKey, requestedVersion);
  if (!model) {
    throw new HttpError(404, "E_MODEL_NOT_FOUND", "Model or model version not found", {
      model_key: modelKey,
      model_version: requestedVersion || null
    });
  }
  if (model.status !== "active") {
    throw new HttpError(409, "E_MODEL_INACTIVE", "Model is not active", {
      model_key: modelKey,
      status: model.status
    });
  }

  const submittedAt = new Date().toISOString();
  const jobId = makeId("job");
  const jobRecord = {
    job_id: jobId,
    batch_id: batch.batch_id,
    model_key: model.model_key,
    model_version: model.version,
    status: "queued",
    submitted_by: principal.sub,
    submitted_by_role: principal.role,
    auth_mode: principal.auth_mode,
    submitted_at: submittedAt,
    updated_at: submittedAt
  };

  const taskRecords = batch.files.map((file) => ({
    task_id: makeId("task"),
    job_id: jobId,
    image_id: file.image_id,
    status: "queued",
    retry_count: 0,
    started_at: null,
    completed_at: null
  }));

  const eventRecords = taskRecords.map((task) => {
    const file = batch.files.find((candidate) => candidate.image_id === task.image_id);
    return {
      event_id: makeId("evt"),
      event_type: "prediction.task.created",
      job_id: jobId,
      batch_id: batch.batch_id,
      task_id: task.task_id,
      image_id: task.image_id,
      headers: {
        schema_version: "1.0.0",
        correlation_id: correlationId,
        job_id: jobId,
        batch_id: batch.batch_id,
        image_id: task.image_id,
        task_id: task.task_id,
        model_key: model.model_key,
        model_version: model.version,
        retry_count: task.retry_count,
        initiated_by_sub: principal.sub,
        initiated_by_role: principal.role
      },
      payload: {
        task_id: task.task_id,
        job_id: jobId,
        batch_id: batch.batch_id,
        image_id: task.image_id,
        model_key: model.model_key,
        model_version: model.version,
        storage_uri: file?.storage_uri || null
      },
      created_at: submittedAt,
      published_at: null
    };
  });

  await store.createPredictionJob(jobRecord, taskRecords, eventRecords);

  return {
    job_id: jobId,
    batch_id: batch.batch_id,
    status: "queued",
    submitted_at: submittedAt
  };
}

export async function getPredictionJobStatus(jobId, principal, store) {
  const job = await store.getPredictionJob(jobId);
  assertJobAccess(job, principal);
  return job;
}

export async function getPredictionJobResults(jobId, principal, store) {
  const job = await store.getPredictionJob(jobId);
  assertJobAccess(job, principal);
  return store.getPredictionResults(jobId);
}

export async function listAdminJobs(query, principal, store) {
  requireRole(principal, ["operator", "admin"]);
  const status = query.get("status")?.trim() || undefined;
  return store.listPredictionJobs({ status });
}

export async function retryPredictionJob(jobId, input, principal, store, correlationId) {
  requireRole(principal, ["operator", "admin"]);
  requireObject(input);

  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!reason) {
    throw badRequest("E_INVALID_INPUT", "reason is required", { field: "reason" });
  }

  const retryResult = await store.retryPredictionJob(jobId, {
    correlationId,
    retriedBySub: principal.sub,
    retriedByRole: principal.role,
    reason
  });

  if (!retryResult) {
    throw new HttpError(404, "E_JOB_NOT_FOUND", "Prediction job not found");
  }
  if (retryResult.retried_tasks === 0) {
    throw badRequest("E_INVALID_INPUT", "Prediction job has no failed tasks to retry", {
      job_id: jobId
    });
  }

  return retryResult;
}

export async function updateModelStatus(modelKey, input, principal, store) {
  requireRole(principal, ["admin"]);
  requireObject(input);

  const status = requireString(input.status, "status");
  if (!modelStatuses.has(status)) {
    throw badRequest("E_INVALID_INPUT", "Unsupported model status", { status });
  }

  const model = await store.updateModelStatus(modelKey, status);
  if (!model) {
    throw new HttpError(404, "E_MODEL_NOT_FOUND", "Model not found", {
      model_key: modelKey
    });
  }

  return model;
}
