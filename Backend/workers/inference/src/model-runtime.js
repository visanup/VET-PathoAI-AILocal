import { createHash } from "node:crypto";
import { PermanentWorkerError } from "./errors.js";

function normalizeConfidence(value) {
  return Number(value.toFixed(5));
}

class HistopathMockModel {
  constructor(modelKey, modelVersion, artifactUri) {
    this.modelKey = modelKey;
    this.modelVersion = modelVersion;
    this.artifactUri = artifactUri;
  }

  async predict(imageBytes, context) {
    const digest = createHash("sha256").update(imageBytes).digest();
    const score = digest[0] / 255;
    const label = score >= 0.5 ? "positive" : "negative";

    return {
      predictionLabel: label,
      confidence: normalizeConfidence(score >= 0.5 ? score : 1 - score),
      rawOutput: {
        classifier: "mock-histopath",
        score,
        checksum_hint: digest.subarray(0, 4).toString("hex"),
        image_size_bytes: imageBytes.length,
        task_id: context.task_id
      }
    };
  }
}

class OocystMockModel {
  constructor(modelKey, modelVersion, artifactUri) {
    this.modelKey = modelKey;
    this.modelVersion = modelVersion;
    this.artifactUri = artifactUri;
  }

  async predict(imageBytes, context) {
    const digest = createHash("sha256").update(imageBytes).digest();
    const confidence = normalizeConfidence((digest[1] + digest[2]) / (255 * 2));
    const count = 1 + (digest[3] % 5);
    const label = count >= 3 ? "oocyst_detected" : "oocyst_not_detected";

    return {
      predictionLabel: label,
      confidence,
      rawOutput: {
        detector: "mock-oocyst",
        detections: Array.from({ length: count }).map((_, index) => ({
          label: "oocyst",
          confidence: normalizeConfidence(Math.max(0.5, confidence - index * 0.05)),
          box: [32 + index * 12, 24 + index * 10, 80, 80]
        })),
        image_size_bytes: imageBytes.length,
        task_id: context.task_id
      }
    };
  }
}

class GenericClassificationMockModel {
  constructor(modelKey, modelVersion, artifactUri) {
    this.modelKey = modelKey;
    this.modelVersion = modelVersion;
    this.artifactUri = artifactUri;
  }

  async predict(imageBytes, context) {
    const digest = createHash("sha256").update(imageBytes).digest();
    const score = ((digest[0] + digest[1]) / 2) / 255;
    const label = score >= 0.5 ? "positive" : "negative";
    return {
      predictionLabel: label,
      confidence: normalizeConfidence(score >= 0.5 ? score : 1 - score),
      rawOutput: {
        classifier: "mock-generic",
        score,
        image_size_bytes: imageBytes.length,
        task_id: context.task_id
      }
    };
  }
}

export async function loadModelRuntime({ modelKey, modelVersion, artifactUri, taskType }) {
  if (!artifactUri || artifactUri.startsWith("storage://models/")) {
    if (modelKey === "histopath-v1") {
      return new HistopathMockModel(modelKey, modelVersion, artifactUri || "builtin://histopath-v1");
    }
    if (modelKey === "oocyst-detector") {
      return new OocystMockModel(modelKey, modelVersion, artifactUri || "builtin://oocyst-detector");
    }
    if (taskType === "classification") {
      return new GenericClassificationMockModel(
        modelKey,
        modelVersion,
        artifactUri || `builtin://${modelKey}`
      );
    }
  }

  if (typeof artifactUri === "string" && artifactUri.startsWith("invalid://")) {
    throw new PermanentWorkerError("Model artifact URI is invalid", {
      artifact_uri: artifactUri
    });
  }

  throw new PermanentWorkerError("No compatible model runtime found", {
    model_key: modelKey,
    model_version: modelVersion,
    artifact_uri: artifactUri || null
  });
}
