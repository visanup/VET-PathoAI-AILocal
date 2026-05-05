import type {
  JobRecord,
  JobResults,
  JobSummaryRecord,
  ModelRecord,
  UploadBatchRecord,
} from '../types/jobs';

export const buildImageContentUrl = (imageId: string) =>
  `/api/v1/uploads/images/${imageId}/content`;

export const mapModelLabel = (model: ModelRecord) =>
  model.version ? `${model.display_name} v${model.version}` : model.display_name;

export const mapJobSummaryToRecord = (summary: JobSummaryRecord): JobRecord => ({
  id: summary.job_id,
  batchId: summary.batch_id,
  status: summary.status,
  modelId: summary.model_key,
  modelVersion: summary.model_version,
  createdAt: summary.submitted_at,
  updatedAt: summary.updated_at,
  submittedBy: summary.submitted_by,
  submittedByRole: summary.submitted_by_role,
  totalImages: summary.total_images,
  completedImages: summary.completed_images,
  failedImages: summary.failed_images,
  pendingImages: summary.pending_images,
  results: null,
  errorMessage: null,
  inferenceTime: null,
});

export const attachBatchToJob = (job: JobRecord, batch: UploadBatchRecord | null): JobRecord => {
  const primaryFile = batch?.files?.[0];
  if (!primaryFile) {
    return job;
  }

  return {
    ...job,
    file: {
      imageId: primaryFile.image_id,
      name: primaryFile.original_name,
      url: buildImageContentUrl(primaryFile.image_id),
    },
  };
};

export const attachResultsToJob = (job: JobRecord, results: JobResults | null): JobRecord => ({
  ...job,
  status: results?.status || job.status,
  completedImages: results?.summary.completed_images ?? job.completedImages,
  failedImages: results?.summary.failed_images ?? job.failedImages,
  totalImages: results?.summary.total_images ?? job.totalImages,
  results,
});
