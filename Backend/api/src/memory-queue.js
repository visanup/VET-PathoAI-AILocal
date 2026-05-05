function cloneMessage(message) {
  return {
    eventId: message.eventId,
    queueType: message.queueType,
    routingKey: message.routingKey,
    body: structuredClone(message.body),
    headers: structuredClone(message.headers)
  };
}

export class MemoryQueueClient {
  constructor(config, store) {
    this.config = config;
    this.store = store;
    this.queues = {
      main: [],
      retry: [],
      dlq: []
    };
  }

  async healthCheck() {
    return {
      driver: "memory",
      status: "ok",
      queues: {
        main: this.queues.main.length,
        retry: this.queues.retry.length,
        dlq: this.queues.dlq.length
      }
    };
  }

  async publishPendingEvents({ jobId } = {}) {
    const pending = await this.store.listPendingJobEvents({
      jobId,
      limit: this.config.publishBatchSize
    });
    const publishedAt = new Date().toISOString();

    for (const eventRecord of pending) {
      this.queues.main.push({
        eventId: eventRecord.event_id,
        queueType: "main",
        routingKey: this.config.mainRoutingKey,
        body: {
          event: eventRecord.event_type,
          payload: eventRecord.payload,
          meta: {
            schema_version: eventRecord.headers.schema_version,
            correlation_id: eventRecord.headers.correlation_id,
            timestamp: publishedAt
          }
        },
        headers: structuredClone(eventRecord.headers)
      });
    }

    if (pending.length > 0) {
      await this.store.markJobEventsPublished(
        pending.map((eventRecord) => eventRecord.event_id),
        publishedAt
      );
    }

    return {
      driver: "memory",
      published_count: pending.length
    };
  }

  async consumeOne({ queueType = "main" } = {}) {
    const queue = this.queues[queueType];
    if (!queue || queue.length === 0) {
      return null;
    }

    const message = queue.shift();
    return cloneMessage(message);
  }

  async ack() {}

  async rejectWithPolicy(delivery, { retryable = true, reason = "" } = {}) {
    const currentRetry = Number(delivery.headers.retry_count || 0);
    const nextHeaders = {
      ...delivery.headers,
      failure_reason: reason
    };

    if (retryable && currentRetry < this.config.retryLimit) {
      this.queues.retry.push({
        ...cloneMessage(delivery),
        queueType: "retry",
        routingKey: this.config.retryRoutingKey,
        headers: {
          ...nextHeaders,
          retry_count: currentRetry + 1
        }
      });
      return { outcome: "retry", retry_count: currentRetry + 1 };
    }

    this.queues.dlq.push({
      ...cloneMessage(delivery),
      queueType: "dlq",
      routingKey: this.config.dlqRoutingKey,
      headers: {
        ...nextHeaders,
        dead_lettered_at: new Date().toISOString(),
        exhausted_retry_count: currentRetry
      }
    });
    return { outcome: "dlq", retry_count: currentRetry };
  }

  async releaseRetryQueue({ limit = Number.POSITIVE_INFINITY } = {}) {
    let released = 0;
    while (this.queues.retry.length > 0 && released < limit) {
      const message = this.queues.retry.shift();
      this.queues.main.push({
        ...message,
        queueType: "main",
        routingKey: this.config.mainRoutingKey
      });
      released += 1;
    }
    return released;
  }

  async reprocessDlqMessages({ limit = 100, initiatedBySub, initiatedByRole, reason = "" } = {}) {
    let reprocessed = 0;
    while (this.queues.dlq.length > 0 && reprocessed < limit) {
      const message = this.queues.dlq.shift();
      this.queues.main.push({
        ...message,
        queueType: "main",
        routingKey: this.config.mainRoutingKey,
        headers: {
          ...message.headers,
          reprocessed_by_sub: initiatedBySub,
          reprocessed_by_role: initiatedByRole,
          reprocess_reason: reason,
          reprocessed_at: new Date().toISOString()
        }
      });
      reprocessed += 1;
    }
    return reprocessed;
  }

  async purgeAll() {
    this.queues.main = [];
    this.queues.retry = [];
    this.queues.dlq = [];
  }

  async close() {}
}
