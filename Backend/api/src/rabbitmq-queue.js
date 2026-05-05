function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseDelivery(message, queueType) {
  return {
    queueType,
    raw: message,
    body: JSON.parse(message.content.toString("utf8")),
    headers: message.properties.headers || {}
  };
}

export class RabbitMqQueueClient {
  constructor(config, store, amqp) {
    this.config = config;
    this.store = store;
    this.amqp = amqp;
    this.connection = null;
    this.channel = null;
  }

  get queueNames() {
    return {
      main: this.config.mainQueueName,
      retry: this.config.retryQueueName,
      dlq: this.config.dlqQueueName
    };
  }

  async connect() {
    this.connection = await this.amqp.connect(this.config.rabbitmqUrl);
    this.channel = await this.connection.createChannel();
    await this.setupTopology();
  }

  async setupTopology() {
    await this.channel.assertExchange(this.config.exchangeName, "direct", {
      durable: true
    });

    await this.channel.assertQueue(this.config.mainQueueName, {
      durable: true
    });
    await this.channel.bindQueue(
      this.config.mainQueueName,
      this.config.exchangeName,
      this.config.mainRoutingKey
    );

    await this.channel.assertQueue(this.config.retryQueueName, {
      durable: true,
      arguments: {
        "x-dead-letter-exchange": this.config.exchangeName,
        "x-dead-letter-routing-key": this.config.mainRoutingKey,
        "x-message-ttl": this.config.retryDelayMs
      }
    });
    await this.channel.bindQueue(
      this.config.retryQueueName,
      this.config.exchangeName,
      this.config.retryRoutingKey
    );

    await this.channel.assertQueue(this.config.dlqQueueName, {
      durable: true
    });
    await this.channel.bindQueue(
      this.config.dlqQueueName,
      this.config.exchangeName,
      this.config.dlqRoutingKey
    );
  }

  async healthCheck() {
    if (!this.channel) {
      throw new Error("RabbitMQ channel is not connected");
    }

    const [main, retry, dlq] = await Promise.all([
      this.channel.checkQueue(this.config.mainQueueName),
      this.channel.checkQueue(this.config.retryQueueName),
      this.channel.checkQueue(this.config.dlqQueueName)
    ]);

    return {
      driver: "rabbitmq",
      status: "ok",
      queues: {
        main: main.messageCount,
        retry: retry.messageCount,
        dlq: dlq.messageCount
      }
    };
  }

  async publishPendingEvents({ jobId } = {}) {
    const pending = await this.store.listPendingJobEvents({
      jobId,
      limit: this.config.publishBatchSize
    });
    const publishedEventIds = [];
    const publishedAt = new Date().toISOString();

    for (const eventRecord of pending) {
      const body = Buffer.from(
        JSON.stringify({
          event: eventRecord.event_type,
          payload: eventRecord.payload,
          meta: {
            schema_version: eventRecord.headers.schema_version,
            correlation_id: eventRecord.headers.correlation_id,
            timestamp: publishedAt
          }
        }),
        "utf8"
      );

      const ok = this.channel.publish(this.config.exchangeName, this.config.mainRoutingKey, body, {
        persistent: true,
        contentType: "application/json",
        messageId: String(eventRecord.event_id),
        headers: eventRecord.headers
      });

      if (!ok) {
        await new Promise((resolve) => this.channel.once("drain", resolve));
      }

      publishedEventIds.push(eventRecord.event_id);
    }

    if (publishedEventIds.length > 0) {
      await this.store.markJobEventsPublished(publishedEventIds, publishedAt);
    }

    return {
      driver: "rabbitmq",
      published_count: publishedEventIds.length
    };
  }

  async consumeOne({ queueType = "main", timeoutMs = 2000 } = {}) {
    const queueName = this.queueNames[queueType];
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const message = await this.channel.get(queueName, { noAck: false });
      if (message) {
        return parseDelivery(message, queueType);
      }
      await wait(25);
    }

    return null;
  }

  async ack(delivery) {
    this.channel.ack(delivery.raw);
  }

  async rejectWithPolicy(delivery, { retryable = true, reason = "" } = {}) {
    const currentRetry = Number(delivery.headers.retry_count || 0);
    const nextHeaders = {
      ...delivery.headers,
      failure_reason: reason
    };

    if (retryable && currentRetry < this.config.retryLimit) {
      this.channel.publish(
        this.config.exchangeName,
        this.config.retryRoutingKey,
        delivery.raw.content,
        {
          persistent: true,
          contentType: "application/json",
          messageId: delivery.raw.properties.messageId,
          headers: {
            ...nextHeaders,
            retry_count: currentRetry + 1
          }
        }
      );
      this.channel.ack(delivery.raw);
      return { outcome: "retry", retry_count: currentRetry + 1 };
    }

    this.channel.publish(
      this.config.exchangeName,
      this.config.dlqRoutingKey,
      delivery.raw.content,
      {
        persistent: true,
        contentType: "application/json",
        messageId: delivery.raw.properties.messageId,
        headers: {
          ...nextHeaders,
          dead_lettered_at: new Date().toISOString(),
          exhausted_retry_count: currentRetry
        }
      }
    );
    this.channel.ack(delivery.raw);
    return { outcome: "dlq", retry_count: currentRetry };
  }

  async reprocessDlqMessages({ limit = 100, initiatedBySub, initiatedByRole, reason = "" } = {}) {
    let reprocessed = 0;
    while (reprocessed < limit) {
      const delivery = await this.consumeOne({ queueType: "dlq", timeoutMs: 50 });
      if (!delivery) break;

      this.channel.publish(
        this.config.exchangeName,
        this.config.mainRoutingKey,
        delivery.raw.content,
        {
          persistent: true,
          contentType: "application/json",
          messageId: delivery.raw.properties.messageId,
          headers: {
            ...delivery.headers,
            reprocessed_by_sub: initiatedBySub,
            reprocessed_by_role: initiatedByRole,
            reprocess_reason: reason,
            reprocessed_at: new Date().toISOString()
          }
        }
      );
      this.channel.ack(delivery.raw);
      reprocessed += 1;
    }

    return reprocessed;
  }

  async purgeAll() {
    await Promise.all([
      this.channel.purgeQueue(this.config.mainQueueName),
      this.channel.purgeQueue(this.config.retryQueueName),
      this.channel.purgeQueue(this.config.dlqQueueName)
    ]);
  }

  async close() {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }
    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}
