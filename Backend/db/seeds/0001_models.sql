insert into models (model_key, display_name, task_type, status)
values
  ('histopath-v1', 'Histopath Model v1', 'classification', 'active'),
  ('oocyst-detector', 'Oocyst Detector', 'detection', 'active'),
  ('hematology-screen', 'Hematology Screening', 'classification', 'active')
on conflict (model_key) do update
set
  display_name = excluded.display_name,
  task_type = excluded.task_type,
  status = excluded.status;

insert into model_versions (model_key, version, artifact_uri, is_default)
values
  ('histopath-v1', '1.0.0', null, false),
  ('histopath-v1', '1.1.0', null, true),
  ('oocyst-detector', '2.0.0', null, true),
  ('hematology-screen', '0.9.0', null, false),
  ('hematology-screen', '1.0.0', null, true)
on conflict (model_key, version) do update
set
  artifact_uri = excluded.artifact_uri,
  is_default = excluded.is_default;
