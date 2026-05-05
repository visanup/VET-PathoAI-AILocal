import { MemoryQueueClient } from "./memory-queue.js";
import { RabbitMqQueueClient } from "./rabbitmq-queue.js";

export class NoopQueueClient {
  async healthCheck() {
    return {
      driver: "none",
      status: "disabled"
    };
  }

  async publishPendingEvents() {
    return {
      driver: "none",
      published_count: 0
    };
  }

  async close() {}
}

export async function createQueue(config, store) {
  if (config.queue.driver === "none") {
    return new NoopQueueClient();
  }

  if (config.queue.driver === "memory") {
    return new MemoryQueueClient(config.queue, store);
  }

  if (config.queue.driver === "rabbitmq") {
    const amqp = await import("amqplib");
    const client = new RabbitMqQueueClient(config.queue, store, amqp.default ?? amqp);
    await client.connect();
    return client;
  }

  throw new Error(`Unsupported queue driver: ${config.queue.driver}`);
}
