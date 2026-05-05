create table if not exists job_events (
  event_id bigserial primary key,
  event_type varchar(128) not null,
  job_id varchar(64) not null references prediction_jobs(job_id),
  batch_id varchar(64) not null references upload_batches(batch_id),
  task_id varchar(64) not null references prediction_tasks(task_id),
  image_id varchar(64) not null references uploaded_images(image_id),
  headers jsonb not null,
  payload jsonb not null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_job_events_job_id on job_events(job_id);
create index if not exists idx_job_events_task_id on job_events(task_id);
create index if not exists idx_job_events_event_type on job_events(event_type);
