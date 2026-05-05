import { useEffect, useState } from 'react';
import { ShieldCheck, Users, Workflow, Cpu, RefreshCcw } from 'lucide-react';
import { Button } from '@mui/material';
import { useApiClient } from '../hooks/useApiClient';
import type { ApiEnvelope, ModelRecord, ModelStatus } from '../types/jobs';

const settingsCards = [
  {
    title: 'Tenant Governance',
    description:
      'Access control is enforced by the backend principal resolved through /api/v1/auth/me.',
    icon: ShieldCheck,
  },
  {
    title: 'Operator Roster',
    description:
      'Operator and admin users can list all jobs and retry failed work from the existing backend pipeline.',
    icon: Users,
  },
  {
    title: 'Workflow Policy',
    description:
      'Model activation state is persisted in the backend model registry and drives upload availability.',
    icon: Workflow,
  },
];

const statuses: ModelStatus[] = ['active', 'inactive', 'deprecated'];

const SettingsPage = () => {
  const api = useApiClient();
  const [models, setModels] = useState<ModelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const response = await api.get<ApiEnvelope<ModelRecord[]>>('/api/v1/admin/models');
      setModels(Array.isArray(response.data?.data) ? response.data.data : []);
    } catch (error) {
      console.error('Failed to fetch admin model registry', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchModels();
  }, []);

  const updateStatus = async (modelKey: string, status: ModelStatus) => {
    setSavingKey(modelKey);
    try {
      await api.patch<ApiEnvelope<ModelRecord>>(`/api/v1/admin/models/${modelKey}`, { status });
      await fetchModels();
    } catch (error) {
      console.error('Failed to update model status', error);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">Admin Console</p>
        <h1 className="text-3xl font-bold font-manrope text-on-surface">System Settings</h1>
        <p className="max-w-2xl text-secondary">
          Administrative workspace now connected to the backend model registry and authorization
          boundaries.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {settingsCards.map(({ title, description, icon: Icon }) => (
          <div
            key={title}
            className="rounded-3xl border border-outline-variant/10 bg-surface-container-lowest p-6 shadow-xl shadow-on-surface/5"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon size={22} />
            </div>
            <h2 className="text-lg font-bold font-manrope text-on-surface">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-secondary">{description}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-outline-variant/10 bg-surface-container-lowest p-8 shadow-xl shadow-on-surface/5">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Cpu size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold font-manrope text-on-surface">Model Registry</h2>
              <p className="text-sm text-secondary">Active statuses are stored in the backend database.</p>
            </div>
          </div>
          <Button
            variant="outlined"
            onClick={() => void fetchModels()}
            startIcon={<RefreshCcw size={16} />}
            className="rounded-full"
          >
            Refresh
          </Button>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="text-sm text-secondary">Loading model registry...</div>
          ) : models.length === 0 ? (
            <div className="text-sm text-secondary">No models returned by the backend.</div>
          ) : (
            models.map((model) => (
              <div
                key={model.model_key}
                className="rounded-2xl border border-outline-variant/10 bg-surface p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="text-lg font-bold font-manrope text-on-surface">
                      {model.display_name}
                    </div>
                    <div className="mt-1 text-xs uppercase tracking-[0.2em] text-secondary">
                      {model.model_key} • {model.version || 'no-default-version'} • {model.task_type}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {statuses.map((status) => (
                      <button
                        key={status}
                        type="button"
                        disabled={savingKey === model.model_key}
                        onClick={() => void updateStatus(model.model_key, status)}
                        className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                          model.status === status
                            ? 'bg-primary text-white'
                            : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
                        }`}
                      >
                        {savingKey === model.model_key ? 'Saving...' : status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
