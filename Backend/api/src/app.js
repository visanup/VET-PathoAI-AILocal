import { HttpError } from "./errors.js";
import { authenticateRequest } from "./auth.js";
import { readJsonBody } from "./json-body.js";
import {
  createPredictionJob,
  getPredictionJobResults,
  getPredictionJobStatus,
  listAdminJobs,
  retryPredictionJob,
  updateModelStatus
} from "./predictions.js";
import { errorEnvelope, getCorrelationId, sendJson, successEnvelope } from "./response.js";
import { createUploadBatch } from "./uploads.js";

function matchUploadRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/uploads\/([^/]+)$/);
  return match ? { uploadBatchId: match[1] } : null;
}

function matchPredictionJobRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/predictions\/jobs\/([^/]+)$/);
  return match ? { jobId: match[1] } : null;
}

function matchImageContentRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/uploads\/images\/([^/]+)\/content$/);
  return match ? { imageId: match[1] } : null;
}

function matchPredictionResultsRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/predictions\/jobs\/([^/]+)\/results$/);
  return match ? { jobId: match[1] } : null;
}

function matchAdminRetryRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/admin\/predictions\/jobs\/([^/]+)\/retry$/);
  return match ? { jobId: match[1] } : null;
}

function matchAdminModelRoute(pathname) {
  const match = pathname.match(/^\/api\/v1\/admin\/models\/([^/]+)$/);
  return match ? { modelKey: match[1] } : null;
}

async function handleProtectedRequest(req, config, handler) {
  const principal = await authenticateRequest(req, config);
  return handler(principal);
}

export function createApiHandler({ config, store, objectStorage, queue }) {
  return async (req, res) => {
    const correlationId = getCorrelationId(req);
    res.setHeader("x-correlation-id", correlationId);

    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const { pathname } = url;

      if (req.method === "GET" && pathname === "/api/v1/health") {
        return sendJson(res, 200, successEnvelope({ status: "ok" }, correlationId));
      }

      if (req.method === "GET" && pathname === "/api/v1/ready") {
        const storeStatus = await store.healthCheck();
        const queueStatus = queue ? await queue.healthCheck() : { driver: "none", status: "disabled" };
        return sendJson(
          res,
          200,
          successEnvelope(
            {
              status: "ready",
              auth_mode: config.authMode,
              storage_root: config.storageRoot,
              store_driver: config.storeDriver,
              queue_driver: config.queue.driver,
              dependencies: {
                store: storeStatus,
                queue: queueStatus
              }
            },
            correlationId
          )
        );
      }

      if (req.method === "GET" && pathname === "/api/v1/auth/me") {
        return await handleProtectedRequest(req, config, async (principal) =>
          sendJson(
            res,
            200,
            successEnvelope(
              {
                sub: principal.sub,
                name: principal.name,
                role: principal.role,
                auth_mode: principal.auth_mode
              },
              correlationId
            )
          )
        );
      }

      if (req.method === "GET" && pathname === "/api/v1/models") {
        return await handleProtectedRequest(req, config, async () => {
          const models = await store.listActiveModels();
          return sendJson(res, 200, successEnvelope(models, correlationId));
        });
      }

      if (req.method === "POST" && pathname === "/api/v1/uploads") {
        return await handleProtectedRequest(req, config, async (principal) => {
          const data = await createUploadBatch(req, principal, config, store, objectStorage);
          return sendJson(res, 201, successEnvelope(data, correlationId));
        });
      }

      if (req.method === "POST" && pathname === "/api/v1/predictions/jobs") {
        return await handleProtectedRequest(req, config, async (principal) => {
          const input = await readJsonBody(req);
          const data = await createPredictionJob(input, principal, store, correlationId);
          if (queue) {
            try {
              await queue.publishPendingEvents({ jobId: data.job_id });
            } catch (error) {
              console.warn(
                JSON.stringify({
                  level: "warn",
                  message: "Queue publish deferred after job creation",
                  job_id: data.job_id,
                  correlation_id: correlationId,
                  error: error.message
                })
              );
            }
          }
          return sendJson(res, 201, successEnvelope(data, correlationId));
        });
      }

      if (req.method === "GET" && pathname === "/api/v1/predictions/jobs") {
        return await handleProtectedRequest(req, config, async (principal) => {
          const status = url.searchParams.get("status")?.trim() || undefined;
          const data = await store.listAccessiblePredictionJobs(principal, { status });
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      if (req.method === "GET" && pathname === "/api/v1/admin/jobs") {
        return await handleProtectedRequest(req, config, async (principal) => {
          const data = await listAdminJobs(url.searchParams, principal, store);
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      if (req.method === "GET" && pathname === "/api/v1/admin/models") {
        return await handleProtectedRequest(req, config, async (principal) => {
          if (!["operator", "admin"].includes(principal.role)) {
            throw new HttpError(403, "E_FORBIDDEN", "Principal does not have access to this endpoint");
          }
          const data = await store.listModels();
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      const uploadRoute = matchUploadRoute(pathname);
      if (req.method === "GET" && uploadRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const batch = await store.getUploadBatch(uploadRoute.uploadBatchId);
          if (!batch) {
            throw new HttpError(404, "E_JOB_NOT_FOUND", "Upload batch not found");
          }
          if (batch.uploaded_by !== principal.sub && !["operator", "admin"].includes(principal.role)) {
            throw new HttpError(403, "E_FORBIDDEN", "Upload batch is not accessible to this principal");
          }
          return sendJson(res, 200, successEnvelope(batch, correlationId));
        });
      }

      const imageContentRoute = matchImageContentRoute(pathname);
      if (req.method === "GET" && imageContentRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const image = await store.getUploadedImage(imageContentRoute.imageId);
          if (!image) {
            throw new HttpError(404, "E_NOT_FOUND", "Uploaded image not found");
          }
          if (image.uploaded_by !== principal.sub && !["operator", "admin"].includes(principal.role)) {
            throw new HttpError(403, "E_FORBIDDEN", "Uploaded image is not accessible to this principal");
          }

          const body = await objectStorage.readStorageUri(image.storage_uri);
          res.writeHead(200, {
            "content-type": image.mime_type || "application/octet-stream",
            "content-length": body.length
          });
          res.end(body);
        });
        return;
      }

      const jobRoute = matchPredictionJobRoute(pathname);
      if (req.method === "GET" && jobRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const data = await getPredictionJobStatus(jobRoute.jobId, principal, store);
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      const resultsRoute = matchPredictionResultsRoute(pathname);
      if (req.method === "GET" && resultsRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const data = await getPredictionJobResults(resultsRoute.jobId, principal, store);
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      const adminRetryRoute = matchAdminRetryRoute(pathname);
      if (req.method === "POST" && adminRetryRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const input = await readJsonBody(req);
          const data = await retryPredictionJob(adminRetryRoute.jobId, input, principal, store, correlationId);
          if (queue) {
            try {
              await queue.publishPendingEvents({ jobId: adminRetryRoute.jobId });
            } catch (error) {
              console.warn(
                JSON.stringify({
                  level: "warn",
                  message: "Queue publish deferred after admin retry",
                  job_id: adminRetryRoute.jobId,
                  correlation_id: correlationId,
                  error: error.message
                })
              );
            }
          }
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      const adminModelRoute = matchAdminModelRoute(pathname);
      if (req.method === "PATCH" && adminModelRoute) {
        return await handleProtectedRequest(req, config, async (principal) => {
          const input = await readJsonBody(req);
          const data = await updateModelStatus(adminModelRoute.modelKey, input, principal, store);
          return sendJson(res, 200, successEnvelope(data, correlationId));
        });
      }

      return sendJson(
        res,
        404,
        errorEnvelope(new HttpError(404, "E_NOT_FOUND", "Route not found"), correlationId)
      );
    } catch (error) {
      const httpError =
        error instanceof HttpError
          ? error
          : new HttpError(500, "E_INTERNAL_ERROR", error?.message || "Internal error");

      return sendJson(res, httpError.statusCode, errorEnvelope(httpError, correlationId));
    }
  };
}
