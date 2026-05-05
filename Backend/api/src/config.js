import path from "node:path";

const ALLOWED_APP_ENVS = new Set(["local-dev", "test", "staging", "production"]);
const ALLOWED_AUTH_MODES = new Set(["dev", "entra"]);
const ALLOWED_ROLES = new Set(["end_user", "operator", "admin"]);
const ALLOWED_STORE_DRIVERS = new Set(["file", "postgres"]);
const ALLOWED_QUEUE_DRIVERS = new Set(["none", "memory", "rabbitmq"]);

function readNumber(env, name, fallback) {
  const value = env[name];
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid numeric environment variable: ${name}`);
  }
  return parsed;
}

export function loadConfigFromEnv(env = process.env) {
  const appEnv = env.APP_ENV || "local-dev";
  if (!ALLOWED_APP_ENVS.has(appEnv)) {
    throw new Error(`Unsupported APP_ENV: ${appEnv}`);
  }

  const authMode = env.AUTH_MODE || "dev";
  if (!ALLOWED_AUTH_MODES.has(authMode)) {
    throw new Error(`Unsupported AUTH_MODE: ${authMode}`);
  }

  const config = {
    appEnv,
    port: readNumber(env, "PORT", 3001),
    authMode,
    storeDriver: env.STORE_DRIVER || "file",
    databaseUrl: env.DATABASE_URL || "",
    entra: {
      tenantId: env.ENTRA_TENANT_ID || "",
      clientId: env.ENTRA_CLIENT_ID || "",
      audience: env.ENTRA_AUDIENCE || "",
      issuer: env.ENTRA_ISSUER || "",
      jwksUri: env.ENTRA_JWKS_URI || ""
    },
    devAuth: {
      enabled: (env.DEV_AUTH_ENABLED || "false").toLowerCase() === "true",
      sub: env.DEV_USER_SUB || "dev-user",
      name: env.DEV_USER_NAME || "Local Developer",
      role: env.DEV_USER_ROLE || "admin"
    },
    storageRoot: path.resolve(process.cwd(), env.OBJECT_STORAGE_ROOT || "var/object-storage"),
    devStoreFile: path.resolve(process.cwd(), env.DEV_STORE_FILE || "var/dev-store/state.json"),
    upload: {
      maxFileCount: readNumber(env, "MAX_UPLOAD_FILE_COUNT", 100),
      maxFileSizeBytes: readNumber(env, "MAX_UPLOAD_FILE_SIZE_BYTES", 10 * 1024 * 1024)
    },
    queue: {
      driver: env.QUEUE_DRIVER || (appEnv === "local-dev" ? "memory" : "rabbitmq"),
      rabbitmqUrl: env.RABBITMQ_URL || "",
      exchangeName: env.QUEUE_EXCHANGE_NAME || "prediction.tasks.exchange",
      mainQueueName: env.QUEUE_MAIN_NAME || "prediction.task.created",
      retryQueueName: env.QUEUE_RETRY_NAME || "prediction.task.retry",
      dlqQueueName: env.QUEUE_DLQ_NAME || "prediction.task.dlq",
      mainRoutingKey: env.QUEUE_MAIN_ROUTING_KEY || "prediction.task.created",
      retryRoutingKey: env.QUEUE_RETRY_ROUTING_KEY || "prediction.task.retry",
      dlqRoutingKey: env.QUEUE_DLQ_ROUTING_KEY || "prediction.task.dlq",
      retryLimit: readNumber(env, "QUEUE_RETRY_LIMIT", 3),
      retryDelayMs: readNumber(env, "QUEUE_RETRY_DELAY_MS", 5000),
      publishBatchSize: readNumber(env, "QUEUE_PUBLISH_BATCH_SIZE", 100)
    }
  };

  if (!ALLOWED_ROLES.has(config.devAuth.role)) {
    throw new Error(`Unsupported DEV_USER_ROLE: ${config.devAuth.role}`);
  }

  if (!ALLOWED_STORE_DRIVERS.has(config.storeDriver)) {
    throw new Error(`Unsupported STORE_DRIVER: ${config.storeDriver}`);
  }

  if (!ALLOWED_QUEUE_DRIVERS.has(config.queue.driver)) {
    throw new Error(`Unsupported QUEUE_DRIVER: ${config.queue.driver}`);
  }

  if (config.authMode === "dev") {
    if (config.appEnv !== "local-dev") {
      throw new Error("AUTH_MODE=dev is only allowed in APP_ENV=local-dev");
    }
    if (!config.devAuth.enabled) {
      throw new Error("DEV_AUTH_ENABLED must be true when AUTH_MODE=dev");
    }
  }

  if (config.authMode === "entra") {
    if (!config.entra.audience || !config.entra.issuer) {
      throw new Error("ENTRA_AUDIENCE and ENTRA_ISSUER are required when AUTH_MODE=entra");
    }
  }

  if (config.storeDriver === "postgres" && !config.databaseUrl) {
    throw new Error("DATABASE_URL is required when STORE_DRIVER=postgres");
  }

  if (config.queue.driver === "rabbitmq" && !config.queue.rabbitmqUrl) {
    throw new Error("RABBITMQ_URL is required when QUEUE_DRIVER=rabbitmq");
  }

  return config;
}

export function loadConfig() {
  return loadConfigFromEnv(process.env);
}
