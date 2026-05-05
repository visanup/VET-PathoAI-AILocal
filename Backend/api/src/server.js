import { createServer } from "node:http";
import { createApiHandler } from "./app.js";
import { loadConfig } from "./config.js";
import { FileSystemObjectStorage } from "./file-storage.js";
import { createQueue } from "./queue.js";
import { createStore } from "./store.js";

const config = loadConfig();
const objectStorage = new FileSystemObjectStorage(config.storageRoot);

const store = await createStore(config);
const queue = await createQueue(config, store);
const server = createServer(createApiHandler({ config, store, objectStorage, queue }));

server.listen(config.port, () => {
  console.log(
    JSON.stringify({
      level: "info",
      message: "API server started",
      port: config.port,
      auth_mode: config.authMode,
      app_env: config.appEnv,
      store_driver: config.storeDriver,
      queue_driver: config.queue.driver
    })
  );
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await queue.close();
    if (store?.pool) {
      await store.pool.end();
    }
    server.close(() => process.exit(0));
  });
}
