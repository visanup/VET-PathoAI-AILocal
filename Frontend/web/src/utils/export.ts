import type { JobRecord } from '../types/jobs';
import {
  buildSpeciesCounts,
  getTopPrediction,
  isOocystModel,
  normalizeClassifications,
  normalizeDetections,
} from './job-results';

const downloadTextFile = (filename: string, mimeType: string, contents: string) => {
  const blob = new Blob([contents], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
};

export const downloadJobAsJson = (job: JobRecord) => {
  downloadTextFile(
    `result_${job.id}.json`,
    'application/json;charset=utf-8',
    JSON.stringify(job, null, 2),
  );
};

export const downloadJobAsCsv = (job: JobRecord) => {
  if (isOocystModel(job)) {
    const speciesCounts = buildSpeciesCounts(job.results, normalizeDetections(job.results));
    const rows = [
      ['species', 'count'],
      ...Object.entries(speciesCounts).map(([species, count]) => [species, String(count)]),
    ];

    downloadTextFile(
      `result_${job.id}_species_summary.csv`,
      'text/csv;charset=utf-8',
      rows.map((row) => row.join(',')).join('\n'),
    );
    return;
  }

  const classifications = normalizeClassifications(job.results);
  const rows = [
    ['prediction', 'confidence'],
    ...classifications.map((classification) => [
      classification.label,
      classification.confidence.toFixed(4),
    ]),
    ['top_prediction', getTopPrediction(job.results)],
  ];

    downloadTextFile(
      `result_${job.id}_classifications.csv`,
      'text/csv;charset=utf-8',
      rows.map((row) => row.join(',')).join('\n'),
    );
};

export const printJobReport = () => {
  window.print();
};
