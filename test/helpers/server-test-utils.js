import fs from "node:fs/promises";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createServer } from "node:http";
import { createApiHandler } from "../../Backend/api/src/app.js";
import { loadConfigFromEnv } from "../../Backend/api/src/config.js";
import { DevStore } from "../../Backend/api/src/dev-store.js";
import { FileSystemObjectStorage } from "../../Backend/api/src/file-storage.js";
import { createQueue } from "../../Backend/api/src/queue.js";
import { createStore } from "../../Backend/api/src/store.js";

export async function createTempPaths() {
  const root = await mkdtemp(path.join(os.tmpdir(), "vet-pathoai-"));
  return {
    root,
    storageRoot: path.join(root, "object-storage"),
    devStoreFile: path.join(root, "dev-store", "state.json")
  };
}

export async function startTestServer({ envOverrides = {}, usePostgres = false } = {}) {
  const temp = await createTempPaths();
  const env = {
    APP_ENV: "local-dev",
    AUTH_MODE: "dev",
    DEV_AUTH_ENABLED: "true",
    DEV_USER_SUB: "dev-user",
    DEV_USER_NAME: "Local Developer",
    DEV_USER_ROLE: "admin",
    STORE_DRIVER: usePostgres ? "postgres" : "file",
    QUEUE_DRIVER: "memory",
    OBJECT_STORAGE_ROOT: temp.storageRoot,
    DEV_STORE_FILE: temp.devStoreFile,
    MAX_UPLOAD_FILE_COUNT: "100",
    MAX_UPLOAD_FILE_SIZE_BYTES: "10485760",
    ...envOverrides
  };

  const config = loadConfigFromEnv(env);
  const objectStorage = new FileSystemObjectStorage(config.storageRoot);
  const store = usePostgres ? await createStore(config) : new DevStore(config.devStoreFile);
  const queue = await createQueue(config, store);
  const server = createServer(createApiHandler({ config, store, objectStorage, queue }));

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    config,
    temp,
    store,
    queue,
    async close() {
      await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
      await queue.close();
      if (store?.pool) {
        await store.pool.end();
      }
      await fs.rm(temp.root, { recursive: true, force: true });
    }
  };
}

export async function uploadImages(baseUrl, files) {
  const form = new FormData();
  for (const file of files) {
    const bytes =
      file.mimeType === "image/png"
        ? Uint8Array.from([0x89, 0x50, 0x4e, 0x47])
        : Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
    form.append("files[]", new Blob([bytes], { type: file.mimeType }), file.filename);
  }

  return fetch(`${baseUrl}/api/v1/uploads`, {
    method: "POST",
    body: form
  });
}

export async function uploadOneImage(baseUrl, filename = "sample.png", mimeType = "image/png") {
  return uploadImages(baseUrl, [{ filename, mimeType }]);
}

export async function postJson(baseUrl, pathname, body) {
  return fetch(`${baseUrl}${pathname}`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
}

export async function patchJson(baseUrl, pathname, body) {
  return fetch(`${baseUrl}${pathname}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
}
