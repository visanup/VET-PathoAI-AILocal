import { useCallback, useEffect, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  TextField,
  InputAdornment,
  TablePagination,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  Search,
  RefreshCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApiClient } from '../hooks/useApiClient';
import type { ApiEnvelope, JobRecord, JobStatus, JobSummaryRecord, UploadBatchRecord } from '../types/jobs';
import { attachBatchToJob, mapJobSummaryToRecord } from '../utils/backend';

type StatusFilter = 'all' | JobStatus;

const StatusBadge = ({ status }: { status: JobStatus }) => {
  switch (status) {
    case 'completed':
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-success-bg text-status-success-text font-bold text-[10px] uppercase tracking-wider">
          <CheckCircle2 size={12} strokeWidth={3} /> Completed
        </div>
      );
    case 'failed':
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-critical-bg text-status-critical-text font-bold text-[10px] uppercase tracking-wider">
          <AlertCircle size={12} strokeWidth={3} /> Failed
        </div>
      );
    case 'partial_failed':
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-critical-bg text-status-critical-text font-bold text-[10px] uppercase tracking-wider">
          <AlertCircle size={12} strokeWidth={3} /> Partial Fail
        </div>
      );
    case 'processing':
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-manager-bg text-status-manager-text font-bold text-[10px] uppercase tracking-wider animate-pulse">
          <Loader2 size={12} strokeWidth={3} className="animate-spin" /> Processing
        </div>
      );
    default:
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-other-bg text-status-other-text font-bold text-[10px] uppercase tracking-wider">
          <Clock size={12} strokeWidth={3} /> Queued
        </div>
      );
  }
};

const JobsPage = () => {
  const api = useApiClient();
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get<ApiEnvelope<JobSummaryRecord[]>>('/api/v1/predictions/jobs', {
        params: statusFilter !== 'all' ? { status: statusFilter } : undefined,
      });

      const jobSummaries = Array.isArray(response.data?.data) ? response.data.data : [];
      const hydratedJobs = await Promise.all(
        jobSummaries.map(async (summary) => {
          const baseJob = mapJobSummaryToRecord(summary);
          try {
            const batchResponse = await api.get<ApiEnvelope<UploadBatchRecord>>(
              `/api/v1/uploads/${summary.batch_id}`,
            );
            return attachBatchToJob(baseJob, batchResponse.data.data);
          } catch {
            return baseJob;
          }
        }),
      );

      setJobs(hydratedJobs);
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const hasActiveJobs = jobs.some((job) => job.status === 'queued' || job.status === 'processing');
    if (!hasActiveJobs) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void fetchJobs();
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [fetchJobs, jobs]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const filteredJobs = jobs.filter(
    (job) =>
      job.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.modelId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.file?.name || '').toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 border-b border-outline-variant/10 pb-10">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-5xl font-extrabold font-manrope tracking-tight text-on-surface leading-[1.1]">
            Diagnostic <span className="text-primary/40 italic font-medium">Archive</span>
          </h1>
          <p className="text-on-surface-variant text-lg font-medium leading-relaxed">
            Job history pulled directly from the backend prediction job registry.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <TextField
            placeholder="Search by job ID, model, or file..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            autoComplete="off"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={20} className="text-on-surface-variant/40 ml-2" />
                </InputAdornment>
              ),
              className:
                'bg-surface-container-low rounded-2xl border-none font-medium text-sm px-2 py-1 focus-within:ring-2 focus-within:ring-primary/20 transition-all',
            }}
            variant="standard"
            className="w-72"
          />
          <IconButton
            onClick={() => void fetchJobs()}
            className="bg-surface-container-low hover:bg-surface-container-highest transition-all p-3 rounded-2xl group"
          >
            <RefreshCcw
              size={22}
              className={`text-on-surface-variant group-hover:text-primary transition-all ${loading ? 'animate-spin' : ''}`}
            />
          </IconButton>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/40 ml-2">
            Status Resolution
          </span>
          <ToggleButtonGroup
            value={statusFilter}
            exclusive
            onChange={(_event, nextValue: StatusFilter | null) => {
              if (nextValue) {
                setStatusFilter(nextValue);
                setPage(0);
              }
            }}
            aria-label="Job status filter"
            className="bg-surface-container-low p-1 rounded-xl border border-outline-variant/5"
          >
            {['all', 'queued', 'processing', 'completed', 'partial_failed', 'failed'].map((value) => (
              <ToggleButton
                key={value}
                value={value}
                className={`px-6 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border-none transition-all ${
                  statusFilter === value
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant/50 hover:bg-white/50'
                }`}
              >
                {value}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>

        <Paper className="rounded-[32px] overflow-hidden border border-outline-variant/5 shadow-[0_20px_40px_rgba(25,28,29,0.04)] bg-surface-container-low">
          <TableContainer>
            <Table>
              <TableHead className="bg-surface-container-high/50">
                <TableRow>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6 pl-10">
                    Diagnostic Identifier
                  </TableCell>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6">
                    Clinical Specimen
                  </TableCell>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6">
                    Inference Node
                  </TableCell>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6 text-center">
                    Resolution
                  </TableCell>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6">
                    Synchronization
                  </TableCell>
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-6 text-right pr-10">
                    Analysis
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody className="bg-surface-container-low">
                {loading
                  ? [...Array(5)].map((_, rowIndex) => (
                      <TableRow key={rowIndex}>
                        {[...Array(6)].map((_, cellIndex) => (
                          <TableCell key={cellIndex} className="py-8 px-10">
                            <div className="h-4 bg-surface-container-high rounded-full w-full animate-pulse"></div>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : filteredJobs
                      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                      .map((job) => (
                        <TableRow
                          key={job.id}
                          hover
                          className="transition-all cursor-pointer group border-b border-outline-variant/5 hover:bg-white/40"
                        >
                          <TableCell className="pl-10 py-6">
                            <span className="font-mono text-[11px] font-bold text-on-surface-variant/40 group-hover:text-primary transition-colors">
                              {job.id.substring(0, 13)}...
                            </span>
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant/30 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                <Database size={18} />
                              </div>
                              <span className="font-manrope font-extrabold text-sm text-on-surface">
                                {job.file?.name || 'specimen_image'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-on-surface">{job.modelId}</span>
                              <span className="text-[9px] font-bold text-on-surface-variant/40 uppercase tracking-widest">
                                {job.modelVersion}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            <StatusBadge status={job.status} />
                          </TableCell>
                          <TableCell className="py-6">
                            <span className="text-xs font-bold text-on-surface-variant/60">
                              {new Date(job.createdAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </TableCell>
                          <TableCell className="text-right pr-10 py-6">
                            <Link to={`/results/${job.id}`}>
                              <button className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface-variant font-bold text-xs hover:bg-primary hover:text-white transition-all group/btn shadow-sm">
                                Open{' '}
                                <ArrowRight
                                  size={14}
                                  className="group-hover/btn:translate-x-0.5 transition-transform"
                                  strokeWidth={3}
                                />
                              </button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                {!loading && filteredJobs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-32">
                      <div className="flex flex-col items-center animate-in zoom-in duration-700">
                        <div className="w-20 h-20 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant/20 mb-6">
                          <Search size={40} strokeWidth={1.5} />
                        </div>
                        <p className="font-manrope font-extrabold text-xl text-on-surface">Archive Empty</p>
                        <p className="text-sm text-on-surface-variant/50 mt-2 font-medium">
                          No prediction jobs matching the current parameters.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[10, 25, 50]}
            component="div"
            count={filteredJobs.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            className="bg-surface-container-high/30 border-t border-outline-variant/10 text-on-surface-variant font-bold"
          />
        </Paper>
      </div>
    </div>
  );
};

export default JobsPage;
