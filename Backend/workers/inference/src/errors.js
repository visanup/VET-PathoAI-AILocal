export class WorkerError extends Error {
  constructor(message, { transient = false, details = {} } = {}) {
    super(message);
    this.transient = transient;
    this.details = details;
  }
}

export class TransientWorkerError extends WorkerError {
  constructor(message, details = {}) {
    super(message, { transient: true, details });
  }
}

export class PermanentWorkerError extends WorkerError {
  constructor(message, details = {}) {
    super(message, { transient: false, details });
  }
}
