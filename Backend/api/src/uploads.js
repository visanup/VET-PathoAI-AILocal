import path from "node:path";
import { badRequest } from "./errors.js";
import { sha256 } from "./hash.js";
import { makeId } from "./ids.js";
import { parseMultipartFormData } from "./multipart.js";

const allowedMimeTypes = new Set(["image/png", "image/jpeg"]);
const allowedExtensions = new Set([".png", ".jpg", ".jpeg"]);

function validateFile(file, config) {
  const extension = path.extname(file.filename || "").toLowerCase();
  if (!allowedExtensions.has(extension)) {
    throw badRequest("E_INVALID_FILE_TYPE", "Unsupported file extension", {
      filename: file.filename
    });
  }
  if (!allowedMimeTypes.has(file.contentType)) {
    throw badRequest("E_INVALID_FILE_TYPE", "Unsupported MIME type", {
      content_type: file.contentType
    });
  }
  if (file.content.length > config.upload.maxFileSizeBytes) {
    throw badRequest("E_FILE_TOO_LARGE", "File exceeds maximum size", {
      filename: file.filename,
      size_bytes: file.content.length
    });
  }
}

export async function createUploadBatch(req, principal, config, store, objectStorage) {
  const parts = await parseMultipartFormData(req);
  const files = parts.filter((part) => part.name === "files[]" || part.name === "files");

  if (files.length === 0) {
    throw badRequest("E_INVALID_INPUT", "At least one file is required");
  }
  if (files.length > config.upload.maxFileCount) {
    throw badRequest("E_TOO_MANY_FILES", "Too many files in a single batch", {
      count: files.length,
      max: config.upload.maxFileCount
    });
  }

  for (const file of files) {
    validateFile(file, config);
  }

  const batchId = makeId("batch");
  const imageRecords = [];

  for (const file of files) {
    const imageId = makeId("img");
    const written = await objectStorage.writeUpload(batchId, imageId, file.filename, file.content);
    imageRecords.push({
      image_id: imageId,
      batch_id: batchId,
      original_name: file.filename,
      storage_uri: written.storage_uri,
      mime_type: file.contentType,
      checksum: sha256(file.content),
      size_bytes: file.content.length,
      created_at: new Date().toISOString()
    });
  }

  const batchRecord = {
    batch_id: batchId,
    uploaded_by: principal.sub,
    uploaded_by_role: principal.role,
    auth_mode: principal.auth_mode,
    total_images: imageRecords.length,
    status: "uploaded",
    created_at: new Date().toISOString()
  };

  await store.createUploadBatch(batchRecord, imageRecords);

  return {
    upload_batch_id: batchId,
    files: imageRecords.map((record) => ({
      image_id: record.image_id,
      original_name: record.original_name,
      storage_uri: record.storage_uri
    }))
  };
}
