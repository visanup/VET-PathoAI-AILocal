create table if not exists models (
  model_key varchar(128) primary key,
  display_name varchar(255) not null,
  task_type varchar(64) not null,
  status varchar(32) not null,
  created_at timestamptz not null default now()
);

create table if not exists model_versions (
  model_key varchar(128) not null references models(model_key),
  version varchar(64) not null,
  artifact_uri text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (model_key, version)
);

create table if not exists upload_batches (
  batch_id varchar(64) primary key,
  uploaded_by varchar(128),
  uploaded_by_role varchar(64),
  auth_mode varchar(16) not null,
  total_images integer not null,
  status varchar(32) not null,
  created_at timestamptz not null default now()
);

create table if not exists uploaded_images (
  image_id varchar(64) primary key,
  batch_id varchar(64) not null references upload_batches(batch_id),
  original_name text not null,
  storage_uri text not null,
  mime_type varchar(128) not null,
  checksum varchar(128),
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists prediction_jobs (
  job_id varchar(64) primary key,
  batch_id varchar(64) not null references upload_batches(batch_id),
  model_key varchar(128) not null references models(model_key),
  model_version varchar(64) not null,
  status varchar(32) not null,
  submitted_by varchar(128),
  submitted_by_role varchar(64),
  auth_mode varchar(16) not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists prediction_tasks (
  task_id varchar(64) primary key,
  job_id varchar(64) not null references prediction_jobs(job_id),
  image_id varchar(64) not null references uploaded_images(image_id),
  status varchar(32) not null,
  retry_count integer not null default 0,
  started_at timestamptz,
  completed_at timestamptz
);

create table if not exists prediction_results (
  result_id bigserial primary key,
  task_id varchar(64) not null references prediction_tasks(task_id),
  job_id varchar(64) not null references prediction_jobs(job_id),
  image_id varchar(64) not null references uploaded_images(image_id),
  prediction_label varchar(256),
  confidence numeric(6,5),
  raw_output jsonb,
  created_at timestamptz not null default now(),
  unique (task_id)
);

create index if not exists idx_uploaded_images_batch_id on uploaded_images(batch_id);
create index if not exists idx_prediction_jobs_batch_id on prediction_jobs(batch_id);
create index if not exists idx_prediction_jobs_status on prediction_jobs(status);
create index if not exists idx_prediction_tasks_job_id on prediction_tasks(job_id);
create index if not exists idx_prediction_tasks_image_id on prediction_tasks(image_id);
create index if not exists idx_prediction_tasks_status on prediction_tasks(status);
create index if not exists idx_prediction_results_job_id on prediction_results(job_id);
create index if not exists idx_prediction_results_image_id on prediction_results(image_id);
