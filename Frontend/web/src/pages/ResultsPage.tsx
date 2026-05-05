import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, AlertCircle, Loader2, Info } from 'lucide-react';
import { Button, Skeleton, IconButton } from '@mui/material';
import OocystResultViewer from '../components/OocystResultViewer';
import HistopathResultViewer from '../components/HistopathResultViewer';
import ExportToolbar from '../components/ExportToolbar';
import type { ApiEnvelope, JobRecord, JobResults, JobSummaryRecord, UploadBatchRecord } from '../types/jobs';
import {
  attachBatchToJob,
  attachResultsToJob,
  mapJobSummaryToRecord,
} from '../utils/backend';
import {
  buildSpeciesCounts,
  getTopPrediction,
  isOocystModel,
  normalizeClassifications,
  normalizeDetections,
} from '../utils/job-results';
import { downloadJobAsCsv, downloadJobAsJson, printJobReport } from '../utils/export';
import { useApiClient } from '../hooks/useApiClient';

const ResultsPage = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const api = useApiClient();
  const [job, setJob] = useState<JobRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!jobId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadJob = async () => {
      try {
        const summaryResponse = await api.get<ApiEnvelope<JobSummaryRecord>>(
          `/api/v1/predictions/jobs/${jobId}`,
        );
        let nextJob = mapJobSummaryToRecord(summaryResponse.data.data);

        try {
          const batchResponse = await api.get<ApiEnvelope<UploadBatchRecord>>(
            `/api/v1/uploads/${nextJob.batchId}`,
          );
          nextJob = attachBatchToJob(nextJob, batchResponse.data.data);
        } catch (batchError) {
          console.warn('Unable to fetch upload batch metadata', batchError);
        }

        const resultsResponse = await api.get<ApiEnvelope<JobResults>>(
          `/api/v1/predictions/jobs/${jobId}/results`,
        );
        nextJob = attachResultsToJob(nextJob, resultsResponse.data.data);

        if (!cancelled) {
          setJob(nextJob);
        }
      } catch (error) {
        console.error('Failed to fetch job details:', error);
        if (!cancelled) {
          setJob(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadJob();

    return () => {
      cancelled = true;
    };
  }, [api, jobId]);

  useEffect(() => {
    if (!jobId || !job || !['queued', 'processing'].includes(job.status)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void (async () => {
        try {
          const summaryResponse = await api.get<ApiEnvelope<JobSummaryRecord>>(
            `/api/v1/predictions/jobs/${jobId}`,
          );
          const resultsResponse = await api.get<ApiEnvelope<JobResults>>(
            `/api/v1/predictions/jobs/${jobId}/results`,
          );

          setJob((currentJob) => {
            const baseJob = mapJobSummaryToRecord(summaryResponse.data.data);
            const withFile = currentJob?.file ? { ...baseJob, file: currentJob.file } : baseJob;
            return attachResultsToJob(withFile, resultsResponse.data.data);
          });
        } catch (error) {
          console.error('Failed to refresh job details', error);
        }
      })();
    }, 3000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [api, job, jobId]);

  if (loading) {
    return (
      <div className="space-y-12 animate-in fade-in duration-700">
        <div className="flex items-center gap-6">
          <Skeleton variant="circular" width={48} height={48} />
          <div className="space-y-2">
            <Skeleton width={300} height={32} />
            <Skeleton width={150} height={16} />
          </div>
        </div>
        <Skeleton variant="rectangular" width="100%" height={600} className="rounded-[32px]" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center animate-in zoom-in-95 duration-500">
        <div className="w-24 h-24 rounded-full bg-error-container/20 text-error flex items-center justify-center mb-8">
          <AlertCircle size={48} />
        </div>
        <h2 className="text-3xl font-extrabold font-manrope tracking-tight mb-4">
          Diagnostic Record Not Found
        </h2>
        <p className="text-on-surface-variant text-lg max-w-md mb-10 font-medium opacity-70">
          The requested job could not be retrieved from the prediction backend.
        </p>
        <Button
          variant="contained"
          onClick={() => navigate('/jobs')}
          className="secondary-gradient px-8 py-3 rounded-xl font-bold"
        >
          Return to Archive
        </Button>
      </div>
    );
  }

  const oocystDetections = normalizeDetections(job.results);
  const speciesCounts = buildSpeciesCounts(job.results, oocystDetections);
  const histopathClassifications = normalizeClassifications(job.results);
  const topPrediction = getTopPrediction(job.results);
  const isOocyst = isOocystModel(job);
  const imageUrl = job.file?.url || '';

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-1000 ease-out">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 border-b border-outline-variant/10 pb-12 print:hidden">
        <div className="flex items-start gap-6">
          <IconButton
            onClick={() => navigate('/jobs')}
            className="bg-surface-container-low hover:bg-surface-container-highest transition-all p-3 rounded-2xl group"
          >
            <ChevronLeft
              size={28}
              className="text-on-surface-variant group-hover:text-primary transition-colors"
            />
          </IconButton>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <h1 className="text-4xl font-extrabold font-manrope tracking-tight text-on-surface">
                Diagnostic Report
              </h1>
              {job.status === 'completed' ? (
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-bold text-xs uppercase tracking-widest shadow-sm">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
                  Finalized
                </div>
              ) : job.status === 'failed' || job.status === 'partial_failed' ? (
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-error-container/50 text-on-error-container font-bold text-xs uppercase tracking-widest">
                  Execution Failed
                </div>
              ) : (
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-highest text-primary font-bold text-xs uppercase tracking-widest animate-pulse border border-primary/20">
                  <Loader2 size={14} className="animate-spin" />
                  Analyzing...
                </div>
              )}
            </div>
            <p className="text-sm font-bold font-inter text-on-surface-variant/50 uppercase tracking-[0.15em] flex items-center gap-2">
              Case ID: <span className="text-primary font-mono select-all">{job.id}</span> •{' '}
              {new Date(job.createdAt).toLocaleString(undefined, {
                dateStyle: 'long',
                timeStyle: 'medium',
              })}
            </p>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <ExportToolbar
            onExportJson={() => downloadJobAsJson(job)}
            onExportCsv={() => downloadJobAsCsv(job)}
            onExportPdf={printJobReport}
          />
        </div>
      </div>

      {(job.status === 'queued' || job.status === 'processing') && (
        <div className="p-10 bg-surface-container-low rounded-[32px] border border-primary/10 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-8">
            <div className="w-16 h-16 rounded-2xl primary-gradient text-white flex items-center justify-center shadow-lg shadow-primary/20">
              <Loader2 size={32} className="animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold font-manrope text-on-surface">
                Processing Specimen Analysis
              </h3>
              <p className="text-on-surface-variant font-medium opacity-70">
                The backend worker is still processing queued image tasks for this job.
              </p>
            </div>
          </div>
        </div>
      )}

      {job.status === 'failed' || job.status === 'partial_failed' ? (
        <div className="p-16 bg-surface-container-low rounded-[40px] border border-error/10 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-error-container/20 text-error flex items-center justify-center mb-8">
            <AlertCircle size={40} />
          </div>
          <h3 className="text-3xl font-extrabold font-manrope text-on-surface">
            Diagnostic Execution Failure
          </h3>
          <p className="text-on-surface-variant text-lg max-w-xl mt-4 mb-12 font-medium opacity-70">
            The job finished with one or more failed image tasks. Review the job state in the backend
            or retry it from an operator/admin account.
          </p>
          <Button
            variant="contained"
            className="primary-gradient hover:primary-gradient-hover px-10 py-4 rounded-xl shadow-lg"
            onClick={() => navigate('/upload')}
          >
            Relaunch Pipeline
          </Button>
        </div>
      ) : (
        <div className="space-y-16">
          <div className="bg-surface rounded-[40px] overflow-hidden">
            {isOocyst ? (
              <OocystResultViewer
                imageUrl={imageUrl}
                detections={oocystDetections}
                speciesCounts={speciesCounts}
              />
            ) : (
              <HistopathResultViewer
                imageUrl={imageUrl}
                results={histopathClassifications}
                topPrediction={topPrediction}
              />
            )}
          </div>

          <div className="bg-surface-container-low rounded-[32px] p-12 border border-outline-variant/5 group">
            <div className="flex items-center gap-4 mb-12">
              <div className="w-10 h-10 rounded-xl bg-surface-container-highest flex items-center justify-center text-on-surface-variant/40 group-hover:text-primary transition-colors">
                <Info size={24} />
              </div>
              <h3 className="text-2xl font-extrabold font-manrope text-on-surface">
                Laboratory Specification
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
              <div className="space-y-2">
                <span className="text-[10px] text-on-surface-variant/50 font-bold uppercase tracking-[0.2em] block">
                  Diagnostic Model
                </span>
                <span className="font-manrope font-extrabold text-lg text-on-surface leading-tight block truncate">
                  {job.modelId}
                </span>
              </div>
              <div className="space-y-2">
                <span className="text-[10px] text-on-surface-variant/50 font-bold uppercase tracking-[0.2em] block">
                  Source Reference
                </span>
                <span className="font-manrope font-extrabold text-lg text-on-surface leading-tight block truncate">
                  {job.file?.name || job.batchId}
                </span>
              </div>
              <div className="space-y-2">
                <span className="text-[10px] text-on-surface-variant/50 font-bold uppercase tracking-[0.2em] block">
                  Completed Images
                </span>
                <span className="font-manrope font-extrabold text-lg text-on-surface leading-tight block">
                  {job.completedImages}/{job.totalImages}
                </span>
              </div>
              <div className="space-y-2">
                <span className="text-[10px] text-on-surface-variant/50 font-bold uppercase tracking-[0.2em] block">
                  Engine Confidence
                </span>
                <div className="flex items-end gap-2">
                  <span className="font-manrope font-extrabold text-3xl text-on-surface leading-none">
                    {isOocyst
                      ? `${oocystDetections[0] ? (oocystDetections[0].confidence * 100).toFixed(1) : '0.0'}`
                      : `${histopathClassifications[0] ? (histopathClassifications[0].confidence * 100).toFixed(1) : '0.0'}`}
                  </span>
                  <span className="text-sm font-bold text-on-surface-variant/40 mb-0.5">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsPage;
