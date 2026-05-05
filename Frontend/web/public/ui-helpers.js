export function isTerminalStatus(status) {
  return ['completed', 'failed', 'partial_failed'].includes(String(status || '').toLowerCase());
}

export function canSubmitPrediction({ uploadBatchId, selectedModelValue, isSubmittingJob }) {
  return Boolean(uploadBatchId && selectedModelValue && !isSubmittingJob);
}

export function buildModelOptionValue(model) {
  return `${model.model_key}@@${model.version || ''}`;
}

export function parseModelOptionValue(value) {
  const [model_key, model_version] = String(value || '').split('@@');
  return {
    model_key,
    model_version: model_version || '',
  };
}

export function buildSessionBadge({ authenticated, authMode, name, role }) {
  if (!authenticated) {
    return {
      label: 'Signed Out',
      description: 'No active session',
    };
  }

  const mode = authMode === 'dev' ? 'Dev Mode Session' : 'Authenticated Session';
  return {
    label: mode,
    description: `${name} (${role})`,
  };
}

export function renderResultsMarkup({ results }) {
  return (results || [])
    .map(
      (result) =>
        `<article data-task-id="${result.task_id}"><strong>${result.prediction_label ?? 'n/a'}</strong><span>${result.confidence ?? 'n/a'}</span></article>`,
    )
    .join('');
}

export function renderAdminJobsMarkup(jobs) {
  return (jobs || [])
    .map(
      (job) =>
        `<section data-job-id="${job.job_id}"><h3>${job.job_id}</h3><p>${job.model_key}</p><button>Retry Job</button></section>`,
    )
    .join('');
}
