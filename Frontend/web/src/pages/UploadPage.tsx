import { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import {
  CloudUpload,
  FileImage,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Scan,
  Database,
  ArrowRight,
} from 'lucide-react';
import {
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
} from '@mui/material';
import { upsertTrackedJob } from '../utils/job-tracker';
import { useApiClient } from '../hooks/useApiClient';
import { useSession } from '../hooks/useSession';
import type { ApiEnvelope, ModelRecord, UploadFileRecord } from '../types/jobs';
import { mapModelLabel } from '../utils/backend';

type UploadStatus = 'idle' | 'success' | 'error';
const buildModelOptionValue = (model: ModelRecord) => `${model.model_key}::${model.version ?? ''}`;

const UploadPage = () => {
  const api = useApiClient();
  const navigate = useNavigate();
  const { principal } = useSession();
  const [models, setModels] = useState<ModelRecord[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingModels, setLoadingModels] = useState(true);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [createdJobId, setCreatedJobId] = useState<string | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      setLoadingModels(true);

      try {
        const response = await api.get<ApiEnvelope<ModelRecord[]>>('/api/v1/models');
        const nextModels = Array.isArray(response.data?.data) ? response.data.data : [];

        setModels(nextModels);
        setSelectedModel((currentSelectedModel) =>
          currentSelectedModel || (nextModels[0] ? buildModelOptionValue(nextModels[0]) : ''),
        );
      } catch (error) {
        console.error('Failed to load diagnostic models', error);
        setErrorMessage('Unable to load diagnostic models from the backend registry.');
        setStatus('error');
      } finally {
        setLoadingModels(false);
      }
    };

    void fetchModels();
  }, [api]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFile(acceptedFiles[0] ?? null);
    setStatus('idle');
    setErrorMessage('');
    setCreatedJobId(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleUpload = async () => {
    const [selectedModelKey, selectedModelVersion] = selectedModel.split('::');
    const activeModel = models.find(
      (model) =>
        model.model_key === selectedModelKey &&
        (model.version ?? '') === (selectedModelVersion ?? ''),
    );

    if (!file || !activeModel) {
      return;
    }

    setUploading(true);
    setProgress(0);
    setStatus('idle');
    setCreatedJobId(null);

    const formData = new FormData();
    formData.append('files[]', file);

    try {
      const uploadResponse = await api.post<ApiEnvelope<{ upload_batch_id: string; files: UploadFileRecord[] }>>(
        '/api/v1/uploads',
        formData,
        {
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 100),
            );
            setProgress(percentCompleted);
          },
        },
      );

      const uploadBatchId = uploadResponse.data.data.upload_batch_id;
      const jobResponse = await api.post<
        ApiEnvelope<{ job_id: string; batch_id: string; status: string; submitted_at: string }>
      >('/api/v1/predictions/jobs', {
        upload_batch_id: uploadBatchId,
        model_key: activeModel.model_key,
        ...(activeModel.version ? { model_version: activeModel.version } : {}),
      });

      setCreatedJobId(jobResponse.data.data.job_id);
      upsertTrackedJob({
        id: jobResponse.data.data.job_id,
        name: file.name,
        tenantId: principal?.sub || 'local',
        progress: 10,
        status: 'queued',
      });
      setStatus('success');
    } catch (error: unknown) {
      const fallbackMessage = 'Upload failed. Please try again.';
      const message =
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        typeof error.response === 'object' &&
        error.response !== null &&
        'data' in error.response &&
        typeof error.response.data === 'object' &&
        error.response.data !== null &&
        'error' in error.response.data &&
        typeof error.response.data.error === 'object' &&
        error.response.data.error !== null &&
        'message' in error.response.data.error &&
        typeof error.response.data.error.message === 'string'
          ? error.response.data.error.message
          : fallbackMessage;

      setStatus('error');
      setErrorMessage(message);
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setCreatedJobId(null);
    setStatus('idle');
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out">
      <div className="max-w-3xl space-y-4 border-b border-outline-variant/10 pb-10">
        <h1 className="text-5xl font-extrabold font-manrope tracking-tight text-on-surface leading-[1.1]">
          Digital Specimen <span className="text-primary/40 italic font-medium">Ingestion</span>
        </h1>
        <p className="text-on-surface-variant text-lg font-medium leading-relaxed">
          Configure your analysis pipeline by selecting a diagnostic model and uploading
          a microscopy image into the existing inference backend.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-4 space-y-8">
          <div className="p-8 bg-surface-container-low rounded-[32px] border border-outline-variant/5 shadow-sm group">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant/40 group-hover:text-primary transition-colors">
                <Scan size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-extrabold font-manrope text-on-surface">Analysis Engine</h3>
            </div>

            <FormControl
              fullWidth
              variant="filled"
              className="bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/10"
            >
              <InputLabel
                id="model-select-label"
                className="font-bold text-on-surface-variant/50"
              >
                Diagnostic Model
              </InputLabel>
              <Select
                labelId="model-select-label"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
                disabled={loadingModels}
                disableUnderline
                className="px-2 pt-2"
              >
                {models.map((model) => (
                  <MenuItem
                    key={buildModelOptionValue(model)}
                    value={buildModelOptionValue(model)}
                    className="py-4"
                  >
                    <div className="flex flex-col">
                      <span className="font-extrabold text-sm text-on-surface">
                        {mapModelLabel(model)}
                      </span>
                      <span className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mt-1">
                        {model.task_type} • {model.status}
                      </span>
                    </div>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <div className="mt-2 px-2">
              <FormHelperText className="font-bold uppercase tracking-tighter text-[9px] opacity-40">
                {loadingModels
                  ? 'Syncing model registry...'
                  : `Session role: ${principal?.role || 'unknown'}`}
              </FormHelperText>
            </div>

            {selectedModel && (
              <div className="mt-8 p-6 bg-surface-container-lowest rounded-2xl border border-outline-variant/5 shadow-inner">
                <p className="text-xs text-on-surface-variant font-medium leading-relaxed italic opacity-80">
                  The selected model will be submitted to the existing prediction API and processed
                  by the same worker/queue pipeline already running in the backend.
                </p>
              </div>
            )}
          </div>

          <div className="p-8 bg-surface-container-high rounded-[32px] border border-outline-variant/5 shadow-sm">
            <h3 className="text-lg font-extrabold font-manrope text-on-surface mb-6">
              Pipeline Health
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/50">
                <span>Ingestion Phase</span>
                <span className="text-primary">{status === 'success' ? '100%' : `${progress}%`}</span>
              </div>
              <div className="h-2 w-full bg-surface-container-lowest rounded-full overflow-hidden">
                <div
                  className="h-full primary-gradient transition-all duration-500 ease-out rounded-full shadow-[0_0_8px_rgba(77,133,0,0.35)]"
                  style={{ width: `${status === 'success' ? 100 : progress}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          {!file ? (
            <div
              {...getRootProps()}
              className={`h-[520px] rounded-[48px] border-2 border-dashed flex flex-col items-center justify-center transition-all duration-500 cursor-pointer p-16 text-center relative overflow-hidden group ${
                isDragActive
                  ? 'border-primary bg-primary/5 shadow-2xl shadow-primary/10 scale-[1.01]'
                  : 'border-outline-variant/20 bg-surface-container-low hover:border-primary/40 hover:bg-surface-container-low/80'
              }`}
            >
              <input {...getInputProps({ autoComplete: 'off' })} />

              <div className="relative z-10 space-y-8 flex flex-col items-center">
                <div className="w-24 h-24 bg-surface-container-lowest rounded-[32px] flex items-center justify-center text-primary mb-2 shadow-xl group-hover:scale-110 transition-transform duration-500 ease-out border border-outline-variant/5">
                  <CloudUpload size={48} strokeWidth={1.5} />
                </div>
                <div className="space-y-3">
                  <h2 className="text-3xl font-extrabold font-manrope text-on-surface tracking-tight">
                    Drop specimen slide here
                  </h2>
                  <p className="text-on-surface-variant/60 text-base max-w-sm font-medium leading-relaxed">
                    Select JPEG or PNG microscopy images.
                    <span className="block mt-1 font-bold text-on-surface-variant/40 uppercase text-[10px] tracking-widest">
                      Maximum file size: 10MB
                    </span>
                  </p>
                </div>
                <Button
                  variant="contained"
                  className="secondary-gradient hover:opacity-90 px-10 py-4 rounded-xl shadow-lg text-on-surface-variant font-bold tracking-tight"
                >
                  Browse Laboratory Files
                </Button>
              </div>

              <div className="absolute top-10 left-10 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity duration-700 pointer-events-none">
                <Scan size={200} strokeWidth={1} />
              </div>
              <div className="absolute bottom-10 right-10 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity duration-700 pointer-events-none">
                <Database size={200} strokeWidth={1} />
              </div>
            </div>
          ) : (
            <div className="bg-surface-container-low rounded-[40px] border border-outline-variant/10 p-10 flex flex-col items-center animate-in zoom-in-95 duration-500 shadow-sm relative overflow-hidden">
              <div className="w-full flex justify-between items-start mb-12 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-surface-container-lowest rounded-3xl flex items-center justify-center text-primary shadow-lg shadow-on-surface/5 border border-outline-variant/5">
                    <FileImage size={40} strokeWidth={1.5} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-extrabold font-manrope text-xl text-on-surface">
                      {file.name}
                    </h4>
                    <p className="text-sm text-on-surface-variant font-bold uppercase tracking-wider opacity-50">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • Ready for neural analysis
                    </p>
                  </div>
                </div>
                {!uploading && (
                  <button
                    type="button"
                    onClick={removeFile}
                    className="p-3 bg-surface-container-lowest hover:bg-error-container/20 text-on-surface-variant hover:text-error rounded-2xl transition-all shadow-sm border border-outline-variant/10"
                  >
                    <X size={24} strokeWidth={2.5} />
                  </button>
                )}
              </div>

              {status === 'idle' && (
                <div className="w-full space-y-6 relative z-10">
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={uploading || !selectedModel || loadingModels}
                    onClick={handleUpload}
                    className={`py-5 rounded-2xl text-xl font-extrabold tracking-tight transition-all ${
                      uploading || !selectedModel || loadingModels
                        ? 'bg-disabled-bg text-disabled-text cursor-not-allowed'
                        : 'primary-gradient hover:primary-gradient-hover shadow-[0_20px_40px_rgba(77,133,0,0.2)]'
                    }`}
                    startIcon={
                      uploading ? (
                        <Loader2 size={24} className="animate-spin" />
                      ) : (
                        <ArrowRight size={24} strokeWidth={2.5} />
                      )
                    }
                  >
                    {uploading ? `Ingesting Specimen Data ${progress}%` : 'Execute Diagnostic Pipeline'}
                  </Button>
                  {!selectedModel && !loadingModels && (
                    <p className="text-center text-xs text-error font-extrabold flex items-center justify-center gap-2 uppercase tracking-widest animate-bounce">
                      <AlertCircle size={16} /> Select analysis engine to proceed
                    </p>
                  )}
                </div>
              )}

              {status === 'success' && (
                <div className="w-full p-12 bg-surface-container-lowest rounded-[32px] border border-primary/10 flex flex-col items-center text-center animate-in zoom-in duration-500 shadow-xl relative z-10">
                  <div className="w-20 h-20 primary-gradient text-white rounded-full flex items-center justify-center mb-8 shadow-lg shadow-primary/20">
                    <CheckCircle2 size={48} strokeWidth={2} />
                  </div>
                  <h3 className="text-3xl font-extrabold font-manrope text-on-surface mb-4">
                    Registration Successful
                  </h3>
                  <p className="text-on-surface-variant text-lg max-w-md mb-12 font-medium opacity-70 leading-relaxed">
                    The image was uploaded and queued in the backend pipeline. Inference is now
                    running on the existing worker stack.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
                    <Button
                      variant="outlined"
                      onClick={removeFile}
                      className="px-10 py-4 rounded-xl font-bold border-outline-variant/30 text-on-surface-variant"
                    >
                      New Specimen
                    </Button>
                    <Button
                      variant="contained"
                      className="primary-gradient hover:primary-gradient-hover px-10 py-4 rounded-xl font-bold shadow-lg"
                      onClick={() => navigate(createdJobId ? `/results/${createdJobId}` : '/jobs')}
                    >
                      {createdJobId ? 'Observe Interpretation' : 'View History'}
                    </Button>
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div className="w-full p-12 bg-surface-container-lowest rounded-[32px] border border-error/10 flex flex-col items-center text-center animate-in shake duration-500 shadow-xl relative z-10">
                  <div className="w-20 h-20 bg-error-container/20 text-error rounded-full flex items-center justify-center mb-8">
                    <AlertCircle size={48} strokeWidth={2} />
                  </div>
                  <h3 className="text-3xl font-extrabold font-manrope text-on-surface mb-4">
                    Ingestion Failed
                  </h3>
                  <p className="text-on-surface-variant text-lg max-w-md mb-12 font-medium opacity-70 leading-relaxed">
                    {errorMessage}
                  </p>
                  <Button
                    variant="contained"
                    onClick={() => setStatus('idle')}
                    className="secondary-gradient px-10 py-4 rounded-xl font-bold text-on-surface-variant"
                  >
                    Recalibrate & Retry
                  </Button>
                </div>
              )}

              <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-primary/5 blur-3xl pointer-events-none"></div>
              <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-primary/5 blur-3xl pointer-events-none"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
