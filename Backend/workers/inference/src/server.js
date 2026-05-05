import { loadConfig } from "../../../api/src/config.js";
import { createInferenceWorker } from "./worker.js";

const config = loadConfig();
const worker = await createInferenceWorker(config);

console.log(
  JSON.stringify({
    level: "info",
    message: "Inference worker started",
    queue_driver: config.queue.driver,
    store_driver: config.storeDriver
  })
);

let stopping = false;

async function runLoop() {
  while (!stopping) {
    const result = await worker.processOne({ timeoutMs: 500 });
    if (!result) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    stopping = true;
    await worker.close();
    process.exit(0);
  });
}

runLoop().catch(async (error) => {
  console.error(
    JSON.stringify({
      level: "error",
      message: error.message
    })
  );
  await worker.close();
  process.exit(1);
});
