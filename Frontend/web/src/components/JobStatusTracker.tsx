import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Activity, ChevronRight, X } from 'lucide-react';
import { Paper, IconButton, LinearProgress } from '@mui/material';
import type { JobStatus } from '../types/jobs';
import {
  loadTrackedJobs,
  removeTrackedJob,
  saveTrackedJobs,
  TRACKED_JOBS_EVENT,
  updateTrackedJob,
  type TrackedJob,
} from '../utils/job-tracker';
import { useApiClient } from '../hooks/useApiClient';

const progressByStatus: Record<JobStatus, number> = {
  queued: 10,
  processing: 60,
  completed: 100,
  failed: 100,
  partial_failed: 100,
};

const JobStatusTracker = () => {
  const api = useApiClient();
  const [trackedJobs, setTrackedJobs] = useState<TrackedJob[]>(() => loadTrackedJobs());
  const [minimized, setMinimized] = useState(false);
  const location = useLocation();
  const shouldHide = location.pathname === '/login' || location.pathname === '/auth/login';

  useEffect(() => {
    const syncTrackedJobs = () => {
      setTrackedJobs(loadTrackedJobs());
    };

    window.addEventListener('storage', syncTrackedJobs);
    window.addEventListener(TRACKED_JOBS_EVENT, syncTrackedJobs);

    return () => {
      window.removeEventListener('storage', syncTrackedJobs);
      window.removeEventListener(TRACKED_JOBS_EVENT, syncTrackedJobs);
    };
  }, []);

  const activeJobs = useMemo(
    () => trackedJobs.filter((job) => job.status === 'queued' || job.status === 'processing'),
    [trackedJobs],
  );

  useEffect(() => {
    if (activeJobs.length === 0) {
      return;
    }

    const refreshStatuses = async () => {
      await Promise.all(
        activeJobs.map(async (job) => {
          try {
            const response = await api.get(`/api/v1/predictions/jobs/${job.id}`);
            const latestStatus = response.data?.data?.status as JobStatus | undefined;
            if (!latestStatus) {
              return;
            }

            updateTrackedJob(job.id, {
              status: latestStatus,
              progress: progressByStatus[latestStatus],
            });
          } catch (error) {
            console.error('Failed to refresh tracker job status', error);
          }
        }),
      );
    };

    void refreshStatuses();
    const intervalId = window.setInterval(() => {
      void refreshStatuses();
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [activeJobs, api]);

  if (shouldHide || trackedJobs.length === 0) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 transition-all duration-500 ${
        minimized ? 'w-12 h-12' : 'w-96'
      }`}
    >
      {minimized ? (
        <IconButton
          onClick={() => setMinimized(false)}
          className="bg-primary text-white shadow-2xl hover:bg-primary-container"
        >
          <Activity size={24} className="animate-pulse" />
        </IconButton>
      ) : (
        <Paper className="rounded-2xl overflow-hidden border border-outline-variant/20 shadow-2xl bg-surface-container-lowest">
          <div className="bg-primary p-3 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
              <Activity size={18} className="animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-widest">Active Analysis</span>
            </div>
            <div className="flex gap-1">
              <IconButton
                size="small"
                onClick={() => setMinimized(true)}
                className="text-white/70 hover:text-white"
              >
                <ChevronRight size={16} />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => saveTrackedJobs([])}
                className="text-white/70 hover:text-white"
              >
                <X size={16} />
              </IconButton>
            </div>
          </div>

          <div className="p-4 space-y-4 max-h-72 overflow-y-auto">
            {trackedJobs.map((job) => (
              <div key={job.id} className="space-y-2 rounded-xl border border-outline-variant/10 p-3">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold truncate w-52">{job.name}</span>
                    <span className="text-[10px] text-secondary uppercase font-medium">
                      {job.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-primary">{job.progress}%</span>
                    <IconButton size="small" onClick={() => removeTrackedJob(job.id)}>
                      <X size={14} />
                    </IconButton>
                  </div>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={job.progress}
                  className="h-1.5 rounded-full bg-surface-container-high"
                />
              </div>
            ))}
          </div>
        </Paper>
      )}
    </div>
  );
};

export default JobStatusTracker;
