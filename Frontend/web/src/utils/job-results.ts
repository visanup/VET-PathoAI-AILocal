import type {
  BackendClassification,
  BackendDetection,
  JobRecord,
  JobResults,
  NormalizedClassification,
  NormalizedDetection,
} from '../types/jobs';

const toNumberTuple = (value: unknown): [number, number, number, number] | null => {
  if (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((entry) => typeof entry === 'number' && Number.isFinite(entry))
  ) {
    return [value[0], value[1], value[2], value[3]];
  }

  return null;
};

const normalizeDetectionBox = (detection: BackendDetection): [number, number, number, number] | null => {
  const directBox = toNumberTuple(detection.box);
  if (directBox) {
    return directBox;
  }

  const tupleBbox = toNumberTuple(detection.bbox);
  if (tupleBbox) {
    return [
      tupleBbox[0],
      tupleBbox[1],
      tupleBbox[0] + tupleBbox[2],
      tupleBbox[1] + tupleBbox[3],
    ];
  }

  const bboxObject = detection.bbox;

  if (
    bboxObject &&
    !Array.isArray(bboxObject) &&
    typeof bboxObject === 'object' &&
    typeof bboxObject.x === 'number' &&
    typeof bboxObject.y === 'number' &&
    typeof bboxObject.w === 'number' &&
    typeof bboxObject.h === 'number'
  ) {
    return [
      bboxObject.x,
      bboxObject.y,
      bboxObject.x + bboxObject.w,
      bboxObject.y + bboxObject.h,
    ];
  }

  return null;
};

export const normalizeDetections = (results: JobResults | null | undefined): NormalizedDetection[] =>
  (results?.results || [])
    .flatMap((result) => {
      const detections = Array.isArray(result.raw_output?.detections)
        ? (result.raw_output?.detections as BackendDetection[])
        : [];
      return detections;
    })
    .map((detection) => {
      const box = normalizeDetectionBox(detection);
      if (!box) {
        return null;
      }

      const species = detection.species || detection.class || detection.label || 'Unspecified';
      return {
        label: detection.label || detection.class || 'Oocyst',
        species,
        confidence: detection.confidence,
        box,
      };
    })
    .filter((detection): detection is NormalizedDetection => detection !== null);

const normalizeClassification = (
  classification: BackendClassification,
): NormalizedClassification => ({
  label:
    classification.label || classification.class || classification.disease || 'Unknown prediction',
  confidence: classification.confidence,
});

export const normalizeClassifications = (
  results: JobResults | null | undefined,
): NormalizedClassification[] => {
  const rawClassifications = (results?.results || [])
    .flatMap((result) => {
      const topK = Array.isArray(result.raw_output?.topK)
        ? (result.raw_output.topK as BackendClassification[])
        : [];
      const classifications = Array.isArray(result.raw_output?.classifications)
        ? (result.raw_output.classifications as BackendClassification[])
        : [];

      if (topK.length > 0) return topK;
      if (classifications.length > 0) return classifications;
      if (result.prediction_label && result.confidence !== null) {
        return [
          {
            label: result.prediction_label,
            confidence: result.confidence,
          },
        ];
      }
      return [];
    })
    .map(normalizeClassification)
    .sort((left, right) => right.confidence - left.confidence);

  const deduplicated = new Map<string, NormalizedClassification>();
  for (const classification of rawClassifications) {
    const existing = deduplicated.get(classification.label);
    if (!existing || classification.confidence > existing.confidence) {
      deduplicated.set(classification.label, classification);
    }
  }

  return [...deduplicated.values()].sort((left, right) => right.confidence - left.confidence);
};

export const buildSpeciesCounts = (
  results: JobResults | null | undefined,
  detections: NormalizedDetection[],
): Record<string, number> => {
  const rawSpeciesCounts = (results?.results || []).find(
    (result) =>
      result.raw_output &&
      typeof result.raw_output === 'object' &&
      !Array.isArray(result.raw_output) &&
      'speciesCounts' in result.raw_output &&
      result.raw_output.speciesCounts &&
      typeof result.raw_output.speciesCounts === 'object',
  )?.raw_output?.speciesCounts as Record<string, number> | undefined;

  if (rawSpeciesCounts && Object.keys(rawSpeciesCounts).length > 0) {
    return rawSpeciesCounts;
  }

  return detections.reduce<Record<string, number>>((accumulator, detection) => {
    accumulator[detection.species] = (accumulator[detection.species] || 0) + 1;
    return accumulator;
  }, {});
};

export const getTopPrediction = (results: JobResults | null | undefined) => {
  return normalizeClassifications(results)[0]?.label || 'Unavailable';
};

export const isOocystModel = (job: Pick<JobRecord, 'modelId' | 'results'>) =>
  job.modelId.toLowerCase().includes('oocyst') || normalizeDetections(job.results).length > 0;
