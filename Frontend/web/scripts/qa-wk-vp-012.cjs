const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.join(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), 'utf8');

function run() {
  const jobsPage = read('src/pages/JobsPage.tsx');
  assert.match(jobsPage, /ToggleButtonGroup/);
  assert.match(jobsPage, /EventSource\(/);
  assert.match(jobsPage, /tenantId/);
  assert.match(jobsPage, /statusFilter/);

  const resultsPage = read('src/pages/ResultsPage.tsx');
  assert.match(resultsPage, /ExportToolbar/);
  assert.match(resultsPage, /downloadJobAsCsv/);
  assert.match(resultsPage, /downloadJobAsJson/);
  assert.match(resultsPage, /useSSE\(/);
  assert.match(resultsPage, /\/api\/v1\/files\/\$\{job\.fileId\}\/download/);

  const tracker = read('src/components/JobStatusTracker.tsx');
  assert.match(tracker, /loadTrackedJobs/);
  assert.match(tracker, /EventSource\(/);
  assert.match(tracker, /TRACKED_JOBS_EVENT/);

  const sseHook = read('src/hooks/useSSE.ts');
  assert.match(sseHook, /new URLSearchParams\(\{ tenantId \}\)/);
  assert.match(sseHook, /eventSource\.addEventListener\('status'/);

  const exportToolbar = read('src/components/ExportToolbar.tsx');
  assert.match(exportToolbar, /CSV Export/);
  assert.match(exportToolbar, /Results export toolbar/);

  const exportUtils = read('src/utils/export.ts');
  assert.match(exportUtils, /result_\$\{job\.id\}_species_summary\.csv/);
  assert.match(exportUtils, /result_\$\{job\.id\}_classifications\.csv/);

  const uploadPage = read('src/pages/UploadPage.tsx');
  assert.match(uploadPage, /upsertTrackedJob/);

  console.log('WK-VP-012 QA passed');
}

try {
  run();
} catch (error) {
  console.error(error);
  process.exit(1);
}
