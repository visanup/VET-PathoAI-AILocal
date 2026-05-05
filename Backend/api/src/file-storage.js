import fs from "node:fs/promises";
import path from "node:path";

function sanitizeFilename(name) {
  return name.replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, "_");
}

function normalizeStoragePath(rootPath, segments) {
  const resolved = path.resolve(rootPath, ...segments);
  const normalizedRoot = path.resolve(rootPath);
  if (!resolved.startsWith(normalizedRoot)) {
    throw new Error("Resolved storage path escapes configured storage root");
  }
  return resolved;
}

export class FileSystemObjectStorage {
  constructor(rootPath) {
    this.rootPath = rootPath;
  }

  async writeUpload(batchId, imageId, filename, content) {
    const safeFilename = sanitizeFilename(filename || "upload.bin");
    const directory = path.join(this.rootPath, "uploads", batchId);
    await fs.mkdir(directory, { recursive: true });
    const filePath = path.join(directory, `${imageId}-${safeFilename}`);
    await fs.writeFile(filePath, content);
    return {
      storage_uri: `storage://uploads/${batchId}/${imageId}-${safeFilename}`,
      absolute_path: filePath
    };
  }

  resolveStorageUri(storageUri) {
    if (typeof storageUri !== "string" || !storageUri.startsWith("storage://")) {
      throw new Error("Unsupported storage URI");
    }

    const relativePath = storageUri.slice("storage://".length);
    const segments = relativePath.split("/").filter(Boolean);
    if (segments.length < 2) {
      throw new Error("Malformed storage URI");
    }

    const [bucket, ...rest] = segments;
    if (bucket !== "uploads") {
      throw new Error(`Unsupported storage bucket: ${bucket}`);
    }

    return normalizeStoragePath(this.rootPath, [bucket, ...rest]);
  }

  async readStorageUri(storageUri) {
    const filePath = this.resolveStorageUri(storageUri);
    return fs.readFile(filePath);
  }
}
