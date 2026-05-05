import type { JobStatus } from '../types/jobs';

export interface TrackedJob {
  id: string;
  name: string;
  tenantId: string;
  progress: number;
  status: JobStatus;
}

const STORAGE_KEY = 'vet-pathoai-active-jobs';
export const TRACKED_JOBS_EVENT = 'vet-pathoai:tracked-jobs-changed';

const isTrackedJob = (value: unknown): value is TrackedJob => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.tenantId === 'string' &&
    typeof candidate.progress === 'number' &&
    typeof candidate.status === 'string'
  );
};

const broadcastTrackedJobsChange = () => {
  window.dispatchEvent(new CustomEvent(TRACKED_JOBS_EVENT));
};

export const loadTrackedJobs = (): TrackedJob[] => {
  const rawValue = window.localStorage.getItem(STORAGE_KEY);
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter(isTrackedJob) : [];
  } catch {
    return [];
  }
};

export const saveTrackedJobs = (jobs: TrackedJob[]) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  broadcastTrackedJobsChange();
};

export const upsertTrackedJob = (job: TrackedJob) => {
  const existingJobs = loadTrackedJobs();
  const nextJobs = [
    job,
    ...existingJobs.filter((existingJob) => existingJob.id !== job.id),
  ];
  saveTrackedJobs(nextJobs);
};

export const updateTrackedJob = (jobId: string, patch: Partial<TrackedJob>) => {
  const nextJobs = loadTrackedJobs().map((job) =>
    job.id === jobId ? { ...job, ...patch } : job,
  );
  saveTrackedJobs(nextJobs);
};

export const removeTrackedJob = (jobId: string) => {
  const nextJobs = loadTrackedJobs().filter((job) => job.id !== jobId);
  saveTrackedJobs(nextJobs);
};
