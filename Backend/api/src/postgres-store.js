export class PostgresStore {
  constructor(pool) {
    this.pool = pool;
  }

  summarizeJobRow(row) {
    const totalImages = Number(row.total_images || 0);
    const completedImages = Number(row.completed_images || 0);
    const failedImages = Number(row.failed_images || 0);
    const startedImages = Number(row.started_images || 0);
    const queuedImages = Number(row.queued_images || 0);
    const pendingImages = queuedImages + startedImages;

    let status = row.status;
    if (totalImages === 0) {
      status = row.status;
    } else if (completedImages === totalImages) {
      status = "completed";
    } else if (failedImages === totalImages) {
      status = "failed";
    } else if (failedImages > 0 && completedImages + failedImages === totalImages) {
      status = "partial_failed";
    } else if (queuedImages === totalImages) {
      status = "queued";
    } else if (startedImages > 0 || completedImages > 0 || failedImages > 0) {
      status = "processing";
    }

    return {
      job_id: row.job_id,
      batch_id: row.batch_id,
      model_key: row.model_key,
      model_version: row.model_version,
      status,
      submitted_by: row.submitted_by,
      submitted_by_role: row.submitted_by_role,
      auth_mode: row.auth_mode,
      total_images: totalImages,
      completed_images: completedImages,
      failed_images: failedImages,
      pending_images: pendingImages,
      submitted_at: row.submitted_at,
      updated_at: row.updated_at
    };
  }

  async healthCheck() {
    await this.pool.query("select 1");
    return {
      driver: "postgres",
      status: "ok"
    };
  }

  async createUploadBatch(batchRecord, imageRecords) {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      await client.query(
        `
          insert into upload_batches (
            batch_id, uploaded_by, uploaded_by_role, auth_mode, total_images, status, created_at
          ) values ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          batchRecord.batch_id,
          batchRecord.uploaded_by,
          batchRecord.uploaded_by_role,
          batchRecord.auth_mode,
          batchRecord.total_images,
          batchRecord.status,
          batchRecord.created_at
        ]
      );

      for (const imageRecord of imageRecords) {
        await client.query(
          `
            insert into uploaded_images (
              image_id, batch_id, original_name, storage_uri, mime_type, checksum, size_bytes, created_at
            ) values ($1, $2, $3, $4, $5, $6, $7, $8)
          `,
          [
            imageRecord.image_id,
            imageRecord.batch_id,
            imageRecord.original_name,
            imageRecord.storage_uri,
            imageRecord.mime_type,
            imageRecord.checksum,
            imageRecord.size_bytes,
            imageRecord.created_at
          ]
        );
      }

      await client.query("commit");
      return batchRecord;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }

  async getUploadBatch(batchId) {
    const batchResult = await this.pool.query(
      `
        select batch_id, uploaded_by, uploaded_by_role, auth_mode, total_images, status, created_at
        from upload_batches
        where batch_id = $1
      `,
      [batchId]
    );

    if (batchResult.rowCount === 0) {
      return null;
    }

    const filesResult = await this.pool.query(
      `
        select image_id, batch_id, original_name, storage_uri, mime_type, checksum, size_bytes, created_at
        from uploaded_images
        where batch_id = $1
        order by created_at asc
      `,
      [batchId]
    );

    return {
      ...batchResult.rows[0],
      files: filesResult.rows
    };
  }

  async listActiveModels() {
    const result = await this.pool.query(
      `
        select
          m.model_key,
          m.display_name,
          mv.version,
          m.status,
          m.task_type
        from models m
        join model_versions mv
          on mv.model_key = m.model_key
        where m.status = 'active'
        order by m.model_key asc, mv.version desc
      `
    );

    return result.rows;
  }

  async listModels() {
    const result = await this.pool.query(
      `
        select
          m.model_key,
          m.display_name,
          mv.version,
          m.status,
          m.task_type
        from models m
        left join model_versions mv
          on mv.model_key = m.model_key
        order by m.model_key asc, mv.version desc
      `
    );

    return result.rows;
  }

  async getModelSelection(modelKey, requestedVersion) {
    const modelResult = await this.pool.query(
      `
        select model_key, display_name, task_type, status
        from models
        where model_key = $1
      `,
      [modelKey]
    );

    if (modelResult.rowCount === 0) {
      return null;
    }

    const versionResult = await this.pool.query(
      requestedVersion
        ? `
            select model_key, version, artifact_uri, is_default
            from model_versions
            where model_key = $1 and version = $2
          `
        : `
            select model_key, version, artifact_uri, is_default
            from model_versions
            where model_key = $1 and is_default = true
          `,
      requestedVersion ? [modelKey, requestedVersion] : [modelKey]
    );

    if (versionResult.rowCount === 0) {
      return null;
    }

    return {
      ...modelResult.rows[0],
      ...versionResult.rows[0]
    };
  }

  async createPredictionJob(jobRecord, taskRecords, eventRecords) {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      await client.query(
        `
          insert into prediction_jobs (
            job_id, batch_id, model_key, model_version, status,
            submitted_by, submitted_by_role, auth_mode, submitted_at, updated_at
          ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `,
        [
          jobRecord.job_id,
          jobRecord.batch_id,
          jobRecord.model_key,
          jobRecord.model_version,
          jobRecord.status,
          jobRecord.submitted_by,
          jobRecord.submitted_by_role,
          jobRecord.auth_mode,
          jobRecord.submitted_at,
          jobRecord.updated_at
        ]
      );

      for (const task of taskRecords) {
        await client.query(
          `
            insert into prediction_tasks (
              task_id, job_id, image_id, status, retry_count, started_at, completed_at
            ) values ($1, $2, $3, $4, $5, $6, $7)
          `,
          [
            task.task_id,
            task.job_id,
            task.image_id,
            task.status,
            task.retry_count,
            task.started_at,
            task.completed_at
          ]
        );
      }

      for (const eventRecord of eventRecords) {
        await client.query(
          `
            insert into job_events (
              event_type, job_id, batch_id, task_id, image_id, headers, payload, published_at, created_at
            ) values ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9)
          `,
          [
            eventRecord.event_type,
            eventRecord.job_id,
            eventRecord.batch_id,
            eventRecord.task_id,
            eventRecord.image_id,
            JSON.stringify(eventRecord.headers),
            JSON.stringify(eventRecord.payload),
            eventRecord.published_at,
            eventRecord.created_at
          ]
        );
      }

      await client.query("commit");
      return jobRecord;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }

  async getPredictionJob(jobId) {
    const result = await this.pool.query(
      `
        select
          j.job_id,
          j.batch_id,
          j.model_key,
          j.model_version,
          j.status,
          j.submitted_by,
          j.submitted_by_role,
          j.auth_mode,
          j.submitted_at,
          j.updated_at,
          count(t.task_id)::int as total_images,
          count(*) filter (where t.status = 'completed')::int as completed_images,
          count(*) filter (where t.status = 'failed')::int as failed_images,
          count(*) filter (where t.status = 'started')::int as started_images,
          count(*) filter (where t.status = 'queued')::int as queued_images
        from prediction_jobs j
        left join prediction_tasks t on t.job_id = j.job_id
        where j.job_id = $1
        group by j.job_id
      `,
      [jobId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    return this.summarizeJobRow(result.rows[0]);
  }

  async getPredictionResults(jobId) {
    const job = await this.getPredictionJob(jobId);
    if (!job) return null;

    const results = await this.pool.query(
      `
        select
          t.image_id,
          t.task_id,
          t.status,
          r.prediction_label,
          r.confidence,
          r.raw_output
        from prediction_tasks t
        left join prediction_results r on r.task_id = t.task_id
        where t.job_id = $1
        order by t.task_id asc
      `,
      [jobId]
    );

    return {
      job_id: job.job_id,
      status: job.status,
      summary: {
        total_images: job.total_images,
        completed_images: job.completed_images,
        failed_images: job.failed_images
      },
      results: results.rows.map((row) => ({
        image_id: row.image_id,
        task_id: row.task_id,
        prediction_label: row.prediction_label,
        confidence: row.confidence === null ? null : Number(row.confidence),
        status: row.status,
        model_key: job.model_key,
        model_version: job.model_version,
        raw_output: row.raw_output
      }))
    };
  }

  async listPredictionJobs({ status } = {}) {
    const result = await this.pool.query(
      `
        select
          j.job_id,
          j.batch_id,
          j.model_key,
          j.model_version,
          j.status,
          j.submitted_by,
          j.submitted_by_role,
          j.auth_mode,
          j.submitted_at,
          j.updated_at,
          count(t.task_id)::int as total_images,
          count(*) filter (where t.status = 'completed')::int as completed_images,
          count(*) filter (where t.status = 'failed')::int as failed_images,
          count(*) filter (where t.status = 'started')::int as started_images,
          count(*) filter (where t.status = 'queued')::int as queued_images
        from prediction_jobs j
        left join prediction_tasks t on t.job_id = j.job_id
        where ($1::varchar is null or j.status = $1)
        group by j.job_id
        order by j.submitted_at desc
      `,
      [status || null]
    );

    return result.rows.map((row) => this.summarizeJobRow(row));
  }

  async listAccessiblePredictionJobs(principal, { status } = {}) {
    const isElevated = ["operator", "admin"].includes(principal.role);
    const result = await this.pool.query(
      `
        select
          j.job_id,
          j.batch_id,
          j.model_key,
          j.model_version,
          j.status,
          j.submitted_by,
          j.submitted_by_role,
          j.auth_mode,
          j.submitted_at,
          j.updated_at,
          count(t.task_id)::int as total_images,
          count(*) filter (where t.status = 'completed')::int as completed_images,
          count(*) filter (where t.status = 'failed')::int as failed_images,
          count(*) filter (where t.status = 'started')::int as started_images,
          count(*) filter (where t.status = 'queued')::int as queued_images
        from prediction_jobs j
        left join prediction_tasks t on t.job_id = j.job_id
        where ($1::boolean = true or j.submitted_by = $2)
          and ($3::varchar is null or j.status = $3)
        group by j.job_id
        order by j.submitted_at desc
      `,
      [isElevated, principal.sub, status || null]
    );

    return result.rows.map((row) => this.summarizeJobRow(row));
  }

  async getUploadedImage(imageId) {
    const result = await this.pool.query(
      `
        select
          ui.image_id,
          ui.batch_id,
          ui.original_name,
          ui.storage_uri,
          ui.mime_type,
          ui.checksum,
          ui.size_bytes,
          ui.created_at,
          ub.uploaded_by,
          ub.uploaded_by_role
        from uploaded_images ui
        join upload_batches ub on ub.batch_id = ui.batch_id
        where ui.image_id = $1
      `,
      [imageId]
    );

    return result.rowCount === 0 ? null : result.rows[0];
  }

  async getTaskExecutionContext(taskId) {
    const result = await this.pool.query(
      `
          select
            t.task_id,
            t.status as task_status,
            t.retry_count,
            j.job_id,
            j.batch_id,
            j.model_key,
            j.model_version,
            m.task_type as model_task_type,
            ui.image_id,
            ui.storage_uri,
            ui.mime_type,
            mv.artifact_uri as model_artifact_uri,
          pr.prediction_label,
          pr.confidence,
          pr.raw_output
          from prediction_tasks t
          join prediction_jobs j on j.job_id = t.job_id
          join models m on m.model_key = j.model_key
          join uploaded_images ui on ui.image_id = t.image_id
          left join model_versions mv
            on mv.model_key = j.model_key
         and mv.version = j.model_version
        left join prediction_results pr on pr.task_id = t.task_id
        where t.task_id = $1
      `,
      [taskId]
    );

    if (result.rowCount === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      task_id: row.task_id,
      task_status: row.task_status,
      retry_count: Number(row.retry_count),
      job_id: row.job_id,
      batch_id: row.batch_id,
      image_id: row.image_id,
      storage_uri: row.storage_uri,
      mime_type: row.mime_type,
        model_key: row.model_key,
        model_version: row.model_version,
        model_task_type: row.model_task_type,
        model_artifact_uri: row.model_artifact_uri,
      result:
        row.prediction_label === null && row.confidence === null && row.raw_output === null
          ? null
          : {
              prediction_label: row.prediction_label,
              confidence: row.confidence === null ? null : Number(row.confidence),
              raw_output: row.raw_output
            }
    };
  }

  async listPendingJobEvents({ jobId, limit = 100 } = {}) {
    const result = await this.pool.query(
      `
        select event_id, event_type, job_id, batch_id, task_id, image_id, headers, payload, created_at, published_at
        from job_events
        where published_at is null
          and ($1::varchar is null or job_id = $1)
        order by created_at asc, event_id asc
        limit $2
      `,
      [jobId || null, limit]
    );

    return result.rows;
  }

  async markJobEventsPublished(eventIds, publishedAt) {
    if (eventIds.length === 0) return;
    await this.pool.query(
      `
        update job_events
        set published_at = $2
        where event_id = any($1::bigint[])
      `,
      [eventIds, publishedAt]
    );
  }

  async markTaskRetryQueued(taskId, nextRetryCount) {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      const taskResult = await client.query(
        `
          select task_id, job_id
          from prediction_tasks
          where task_id = $1
          for update
        `,
        [taskId]
      );

      if (taskResult.rowCount === 0) {
        throw new Error(`Unknown task_id: ${taskId}`);
      }

      const now = new Date().toISOString();
      await client.query(
        `
          update prediction_tasks
          set status = 'queued', retry_count = $2, started_at = null, completed_at = null
          where task_id = $1
        `,
        [taskId, nextRetryCount]
      );

      await client.query(
        `update prediction_jobs set status = 'queued', updated_at = $2 where job_id = $1`,
        [taskResult.rows[0].job_id, now]
      );

      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }

  async retryPredictionJob(jobId, retryContext) {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      const jobResult = await client.query(
        `
          select job_id, batch_id, model_key, model_version, status
          from prediction_jobs
          where job_id = $1
          for update
        `,
        [jobId]
      );

      if (jobResult.rowCount === 0) {
        await client.query("rollback");
        return null;
      }

      const failedTasksResult = await client.query(
        `
          select t.task_id, t.image_id, t.retry_count, ui.storage_uri
          from prediction_tasks t
          join uploaded_images ui on ui.image_id = t.image_id
          where t.job_id = $1 and t.status = 'failed'
          order by t.task_id asc
          for update
        `,
        [jobId]
      );

      if (failedTasksResult.rowCount === 0) {
        await client.query("commit");
        return {
          job_id: jobId,
          status: jobResult.rows[0].status,
          retried_tasks: 0,
          retried_at: new Date().toISOString()
        };
      }

      const retriedAt = new Date().toISOString();
      const job = jobResult.rows[0];

      for (const task of failedTasksResult.rows) {
        const nextRetryCount = Number(task.retry_count) + 1;
        await client.query(
          `
            update prediction_tasks
            set status = 'queued', retry_count = $2, started_at = null, completed_at = null
            where task_id = $1
          `,
          [task.task_id, nextRetryCount]
        );

        await client.query(
          `
            insert into job_events (
              event_type, job_id, batch_id, task_id, image_id, headers, payload, published_at, created_at
            ) values ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9)
          `,
          [
            "prediction.task.created",
            job.job_id,
            job.batch_id,
            task.task_id,
            task.image_id,
            JSON.stringify({
              schema_version: "1.0.0",
              correlation_id: retryContext.correlationId,
              job_id: job.job_id,
              batch_id: job.batch_id,
              image_id: task.image_id,
              task_id: task.task_id,
              model_key: job.model_key,
              model_version: job.model_version,
              retry_count: nextRetryCount,
              initiated_by_sub: retryContext.retriedBySub,
              initiated_by_role: retryContext.retriedByRole
            }),
            JSON.stringify({
              task_id: task.task_id,
              job_id: job.job_id,
              batch_id: job.batch_id,
              image_id: task.image_id,
              model_key: job.model_key,
              model_version: job.model_version,
              storage_uri: task.storage_uri,
              retry_reason: retryContext.reason
            }),
            null,
            retriedAt
          ]
        );
      }

      await client.query(
        `update prediction_jobs set status = 'queued', updated_at = $2 where job_id = $1`,
        [jobId, retriedAt]
      );

      await client.query("commit");
      return {
        job_id: jobId,
        status: "queued",
        retried_tasks: failedTasksResult.rowCount,
        retried_at: retriedAt
      };
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }

  async updateModelStatus(modelKey, status) {
    const updateResult = await this.pool.query(
      `
        update models
        set status = $2
        where model_key = $1
        returning model_key, display_name, task_type, status
      `,
      [modelKey, status]
    );

    if (updateResult.rowCount === 0) {
      return null;
    }

    const versionResult = await this.pool.query(
      `
        select version
        from model_versions
        where model_key = $1 and is_default = true
      `,
      [modelKey]
    );

    return {
      ...updateResult.rows[0],
      version: versionResult.rows[0]?.version || null
    };
  }

  async applyTaskOutcome(taskId, outcome) {
    const client = await this.pool.connect();
    try {
      await client.query("begin");
      const taskResult = await client.query(
        `
          select task_id, job_id, image_id, status, started_at, completed_at
          from prediction_tasks
          where task_id = $1
          for update
        `,
        [taskId]
      );

      if (taskResult.rowCount === 0) {
        throw new Error(`Unknown task_id: ${taskId}`);
      }

      const task = taskResult.rows[0];
      const now = new Date().toISOString();
      if (outcome.status === "started") {
        await client.query(
          `update prediction_tasks set status = 'started', started_at = $2, completed_at = null where task_id = $1`,
          [taskId, now]
        );
      } else if (outcome.status === "completed") {
        await client.query(
          `
            update prediction_tasks
            set status = 'completed', started_at = coalesce(started_at, $2), completed_at = $2
            where task_id = $1
          `,
          [taskId, now]
        );
        await client.query(
          `
            insert into prediction_results (
              task_id, job_id, image_id, prediction_label, confidence, raw_output, created_at
            ) values ($1, $2, $3, $4, $5, $6::jsonb, $7)
            on conflict (task_id) do update
            set prediction_label = excluded.prediction_label,
                confidence = excluded.confidence,
                raw_output = excluded.raw_output,
                created_at = excluded.created_at
          `,
          [
            taskId,
            task.job_id,
            task.image_id,
            outcome.predictionLabel ?? null,
            outcome.confidence ?? null,
            JSON.stringify(outcome.rawOutput ?? null),
            now
          ]
        );
      } else if (outcome.status === "failed") {
        await client.query(
          `
            update prediction_tasks
            set status = 'failed', started_at = coalesce(started_at, $2), completed_at = $2
            where task_id = $1
          `,
          [taskId, now]
        );
      } else {
        throw new Error(`Unsupported task outcome status: ${outcome.status}`);
      }

      const summaryResult = await client.query(
        `
          select
            count(*)::int as total_images,
            count(*) filter (where status = 'completed')::int as completed_images,
            count(*) filter (where status = 'failed')::int as failed_images,
            count(*) filter (where status = 'started')::int as started_images,
            count(*) filter (where status = 'queued')::int as queued_images
          from prediction_tasks
          where job_id = $1
        `,
        [task.job_id]
      );

      const summary = this.summarizeJobRow({
        job_id: task.job_id,
        batch_id: "",
        model_key: "",
        model_version: "",
        status: "processing",
        submitted_by: "",
        submitted_by_role: "",
        auth_mode: "",
        submitted_at: now,
        updated_at: now,
        ...summaryResult.rows[0]
      });

      await client.query(
        `update prediction_jobs set status = $2, updated_at = $3 where job_id = $1`,
        [task.job_id, summary.status, now]
      );

      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
}
