export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'partial_failed';
export type ModelStatus = 'active' | 'inactive' | 'deprecated';
export type UserRole = 'end_user' | 'operator' | 'admin';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta: {
    correlation_id: string;
    timestamp: string;
  };
}

export interface SessionPrincipal {
  sub: string;
  name: string;
  role: UserRole;
  auth_mode: 'dev' | 'entra';
}

export interface ModelRecord {
  model_key: string;
  display_name: string;
  version: string | null;
  status: ModelStatus;
  task_type: string;
}

export interface UploadFileRecord {
  image_id: string;
  original_name: string;
  storage_uri: string;
}

export interface UploadBatchRecord {
  batch_id: string;
  uploaded_by: string;
  uploaded_by_role: UserRole;
  auth_mode: 'dev' | 'entra';
  total_images: number;
  status: string;
  created_at: string;
  files: UploadFileRecord[];
}

export interface JobSummaryRecord {
  job_id: string;
  batch_id: string;
  model_key: string;
  model_version: string;
  status: JobStatus;
  submitted_by: string;
  submitted_by_role: UserRole;
  auth_mode: 'dev' | 'entra';
  total_images: number;
  completed_images: number;
  failed_images: number;
  pending_images: number;
  submitted_at: string;
  updated_at: string;
}

export interface BackendDetection {
  label?: string;
  species?: string;
  class?: string;
  confidence: number;
  box?: [number, number, number, number];
  bbox?:
    | [number, number, number, number]
    | {
        x: number;
        y: number;
        w: number;
        h: number;
      };
}

export interface BackendClassification {
  label?: string;
  class?: string;
  disease?: string;
  confidence: number;
}

export interface JobResults {
  job_id: string;
  status: JobStatus;
  summary: {
    total_images: number;
    completed_images: number;
    failed_images: number;
  };
  results: Array<{
    image_id: string;
    task_id: string;
    prediction_label: string | null;
    confidence: number | null;
    status: JobStatus | 'started';
    model_key: string;
    model_version: string;
    raw_output: Record<string, unknown> | null;
  }>;
}

export interface JobFile {
  imageId?: string;
  name?: string;
  url?: string;
}

export interface JobRecord {
  id: string;
  batchId: string;
  status: JobStatus;
  modelId: string;
  modelVersion: string;
  createdAt: string;
  updatedAt: string;
  submittedBy: string;
  submittedByRole: UserRole;
  totalImages: number;
  completedImages: number;
  failedImages: number;
  pendingImages: number;
  results: JobResults | null;
  errorMessage?: string | null;
  inferenceTime?: number | null;
  file?: JobFile;
}

export interface NormalizedDetection {
  label: string;
  species: string;
  confidence: number;
  box: [number, number, number, number];
}

export interface NormalizedClassification {
  label: string;
  confidence: number;
}
