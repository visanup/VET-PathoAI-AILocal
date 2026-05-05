import { useEffect, useMemo, useState } from 'react';
import { Activity, FileCheck, Clock, BarChart3, ArrowUpRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@mui/material';
import { useApiClient } from '../hooks/useApiClient';
import type { ApiEnvelope, JobRecord, JobSummaryRecord } from '../types/jobs';
import { mapJobSummaryToRecord } from '../utils/backend';

const StatCard = ({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  color: string;
}) => (
  <div className="p-8 bg-surface-container-lowest rounded-2xl transition-all hover:shadow-[0_12px_32px_rgba(25,28,29,0.06)] group relative overflow-hidden">
    <div
      className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${color} transition-transform group-hover:scale-110 duration-300 shadow-sm`}
    >
      <Icon size={28} strokeWidth={2} />
    </div>
    <div className="flex flex-col">
      <span className="text-on-surface-variant/60 text-xs font-bold uppercase tracking-[0.1em] mb-2 font-inter">
        {label}
      </span>
      <span className="text-4xl font-extrabold font-manrope tracking-tight text-on-surface">
        {value}
      </span>
    </div>
    <div className="absolute -right-2 -bottom-2 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-500">
      <Icon size={100} strokeWidth={1} />
    </div>
  </div>
);

const Dashboard = () => {
  const api = useApiClient();
  const [jobs, setJobs] = useState<JobRecord[]>([]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await api.get<ApiEnvelope<JobSummaryRecord[]>>('/api/v1/predictions/jobs');
        const nextJobs = Array.isArray(response.data?.data)
          ? response.data.data.map(mapJobSummaryToRecord)
          : [];
        setJobs(nextJobs);
      } catch (error) {
        console.error('Failed to load dashboard jobs', error);
      }
    };

    void fetchJobs();
  }, [api]);

  const activeJobs = jobs.filter((job) => job.status === 'queued' || job.status === 'processing');
  const completedToday = jobs.filter((job) => {
    if (job.status !== 'completed') {
      return false;
    }
    const submittedDate = new Date(job.createdAt);
    const now = new Date();
    return submittedDate.toDateString() === now.toDateString();
  });
  const recentJobs = jobs.slice(0, 5);
  const averageCompletion = useMemo(() => {
    const completed = jobs.filter((job) => job.status === 'completed');
    if (completed.length === 0) {
      return 'N/A';
    }

    const ratio =
      completed.reduce((total, job) => total + job.completedImages / Math.max(job.totalImages, 1), 0) /
      completed.length;
    return `${(ratio * 100).toFixed(0)}%`;
  }, [jobs]);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-outline-variant/10 pb-10">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-5xl font-extrabold font-manrope tracking-tight text-on-surface leading-[1.1]">
            Laboratory <span className="text-primary/40 italic font-medium">Command</span> Center
          </h1>
          <p className="text-on-surface-variant text-lg font-medium leading-relaxed">
            Live operational view backed by the same prediction API, queue, and worker pipeline
            currently serving the application.
          </p>
        </div>
        <Link to="/upload" className="shrink-0">
          <Button
            variant="contained"
            size="large"
            className="primary-gradient hover:primary-gradient-hover px-10 py-4 rounded-xl shadow-xl shadow-primary/20 text-base font-bold tracking-tight"
            startIcon={<Activity size={20} strokeWidth={2.5} />}
          >
            Initialize Analysis
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard
          icon={Activity}
          label="Active Jobs"
          value={String(activeJobs.length)}
          color="bg-primary-fixed text-on-primary-fixed-variant"
        />
        <StatCard
          icon={FileCheck}
          label="Completed Today"
          value={String(completedToday.length)}
          color="bg-secondary-container text-on-secondary-container"
        />
        <StatCard
          icon={Clock}
          label="Completion Ratio"
          value={averageCompletion}
          color="bg-tertiary-fixed text-on-tertiary-fixed-variant"
        />
        <StatCard
          icon={BarChart3}
          label="Total Jobs"
          value={String(jobs.length)}
          color="bg-surface-container-highest text-on-surface-variant"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-4">
        <div className="lg:col-span-2 bg-surface-container-low rounded-[32px] p-10 relative">
          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold font-manrope text-on-surface">
                Recent Laboratory Activity
              </h3>
              <p className="text-sm text-on-surface-variant/60 font-medium">
                Most recent prediction jobs visible to the current signed-in principal.
              </p>
            </div>
            <Link
              to="/jobs"
              className="text-primary text-sm font-extrabold flex items-center gap-2 px-4 py-2 hover:bg-primary/5 rounded-lg transition-colors group"
            >
              Audit Full Archive{' '}
              <ArrowUpRight
                size={18}
                className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </Link>
          </div>

          <div className="space-y-3">
            {recentJobs.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-lowest p-10 text-sm font-medium text-on-surface-variant/60">
                No prediction jobs have been submitted yet.
              </div>
            ) : (
              recentJobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/results/${job.id}`}
                  className="flex items-center justify-between p-5 bg-surface-container-lowest rounded-2xl hover:shadow-md transition-all cursor-pointer group border border-transparent hover:border-outline-variant/10"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant/40 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <FileCheck size={24} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-base text-on-surface">{job.modelId}</span>
                      <span className="text-xs text-on-surface-variant font-medium opacity-60">
                        {job.status} • {new Date(job.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-container animate-pulse"></div>
                        <span className="text-xs font-bold text-primary uppercase tracking-wider">
                          {job.completedImages}/{job.totalImages}
                        </span>
                      </div>
                      <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-tighter opacity-40">
                        {job.modelVersion}
                      </span>
                    </div>
                    <div className="p-2 rounded-full group-hover:bg-primary/5 text-outline-variant group-hover:text-primary transition-all">
                      <ChevronRight size={20} />
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div className="primary-gradient text-white rounded-[32px] p-10 shadow-2xl shadow-primary/20 relative overflow-hidden group">
            <div className="relative z-10 space-y-8">
              <div className="space-y-2">
                <h3 className="text-2xl font-extrabold font-manrope tracking-tight">Backend Health</h3>
                <p className="text-white/70 text-sm font-medium leading-relaxed">
                  Current job completion ratio across the records visible to this principal.
                </p>
              </div>
              <div className="space-y-4">
                <div className="text-7xl font-extrabold font-manrope tracking-tighter tabular-nums">
                  {averageCompletion === 'N/A' ? '0' : averageCompletion.replace('%', '')}
                  <span className="text-2xl opacity-40">%</span>
                </div>
                <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden backdrop-blur-md">
                  <div
                    className="bg-white h-full rounded-full shadow-[0_0_12px_rgba(255,255,255,0.5)]"
                    style={{ width: averageCompletion === 'N/A' ? '0%' : averageCompletion }}
                  ></div>
                </div>
              </div>
              <div className="pt-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                  Status: Connected
                </span>
              </div>
            </div>
            <div className="absolute -right-8 -bottom-8 text-white opacity-[0.07] group-hover:scale-110 transition-transform duration-700">
              <Activity size={240} strokeWidth={1.5} />
            </div>
          </div>

          <div className="bg-surface-container-high rounded-[32px] p-10 border border-outline-variant/5">
            <h3 className="text-xl font-extrabold font-manrope text-on-surface mb-8">Laboratory Insights</h3>
            <div className="space-y-8">
              <div className="flex gap-5">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0 shadow-[0_0_8px_var(--color-primary)]"></div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-on-surface">Queue-backed processing</p>
                  <p className="text-xs font-medium text-on-surface-variant leading-relaxed opacity-70">
                    Uploads are persisted first, then converted into prediction jobs and processed by the inference worker.
                  </p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className="w-1.5 h-1.5 rounded-full bg-tertiary mt-2 shrink-0 shadow-[0_0_8px_var(--color-tertiary)]"></div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-on-surface">Per-image task accounting</p>
                  <p className="text-xs font-medium text-on-surface-variant leading-relaxed opacity-70">
                    Job progress is derived from queued, processing, completed, and failed image tasks in the backend.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChevronRight = ({ size }: { size: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export default Dashboard;
