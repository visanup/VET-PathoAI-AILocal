create index if not exists idx_job_events_published_at on job_events(published_at);
create index if not exists idx_job_events_job_id_published_at on job_events(job_id, published_at);
