# VET-PathoAI Inference Web App - operation.md
Version: v1.0
Date: 2026-05-04

> à¹€à¸­à¸à¸ªà¸²à¸£à¸™à¸µà¹‰à¸„à¸·à¸­ Operations / Runbook à¸ªà¸³à¸«à¸£à¸±à¸š Day-2 Operations
> à¸­à¹‰à¸²à¸‡à¸­à¸´à¸‡à¹€à¸­à¸à¸ªà¸²à¸£: [contract.md](/D:/VET-PathoAI-AILocal/docs/04-Contract/contract.md) -> [specs.md](/D:/VET-PathoAI-AILocal/docs/05-Specs/specs.md) -> [blueprint.md](/D:/VET-PathoAI-AILocal/docs/00-Blueprint/blueprint.md)

---

## 0) à¹€à¸›à¹‰à¸²à¸«à¸¡à¸²à¸¢à¸‚à¸­à¸‡à¹€à¸­à¸à¸ªà¸²à¸£à¸™à¸µà¹‰
- à¹ƒà¸Šà¹‰à¹€à¸›à¹‡à¸™ runbook à¸à¸¥à¸²à¸‡à¸ªà¸³à¸«à¸£à¸±à¸šà¸—à¸µà¸¡ Dev, Ops, Infra, à¹à¸¥à¸° QA
- à¸à¸³à¸«à¸™à¸”à¸§à¸´à¸˜à¸µà¸”à¸¹à¹à¸¥à¸£à¸°à¸šà¸šà¸«à¸¥à¸±à¸‡ deploy à¹à¸¥à¹‰à¸§à¹ƒà¸™à¸£à¸°à¸”à¸±à¸š daily operation
- à¸à¸³à¸«à¸™à¸”à¹à¸™à¸§à¸—à¸²à¸‡à¸•à¸­à¸šà¸ªà¸™à¸­à¸‡ incident à¸—à¸µà¹ˆà¹€à¸à¸µà¹ˆà¸¢à¸§à¸à¸±à¸š login, upload, queue, worker, model, database, à¹à¸¥à¸° DLQ
- à¸à¸³à¸«à¸™à¸” operational policy à¸ªà¸³à¸«à¸£à¸±à¸š `Microsoft Entra ID` à¹à¸¥à¸° `AUTH_MODE=dev`
- à¹ƒà¸Šà¹‰à¹€à¸›à¹‡à¸™ minimum go-live checklist à¸à¹ˆà¸­à¸™à¹€à¸›à¸´à¸”à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ environment à¸ˆà¸£à¸´à¸‡

## 1) Service Inventory
### 1.1 Apps / Services (Online)
- `Frontend/web`
  - à¸«à¸™à¹‰à¸²à¸ˆà¸­ login, upload, model selection, status, results, à¹à¸¥à¸° admin views
- `Backend/api`
  - API à¸ªà¸³à¸«à¸£à¸±à¸š auth, uploads, predictions, admin retry, model management
- `upload service`
  - à¸£à¸±à¸šà¹„à¸Ÿà¸¥à¹Œà¸ à¸²à¸žà¹à¸¥à¸°à¸ˆà¸±à¸”à¹€à¸à¹‡à¸šà¸¥à¸‡ object storage

### 1.2 Workers (Async)
- `Backend/workers/inference`
  - consume prediction tasks à¸ˆà¸²à¸ queue
  - à¹‚à¸«à¸¥à¸” model, preprocess à¸ à¸²à¸ž, run inference, persist results

### 1.3 Stateful Infrastructure
- `PostgreSQL`
  - à¹€à¸à¹‡à¸š metadata, jobs, tasks, results, model catalog
- `Object Storage`
  - à¹€à¸à¹‡à¸š raw images à¹à¸¥à¸° optional output artifacts
- `RabbitMQ` à¸«à¸£à¸·à¸­ message broker à¸—à¸µà¹ˆà¹€à¸—à¸µà¸¢à¸šà¹€à¸—à¹ˆà¸²
  - à¹€à¸à¹‡à¸š prediction task queue, retry queue, dead letter queue
- `Microsoft Entra ID`
  - identity provider à¸ªà¸³à¸«à¸£à¸±à¸š staging/production

## 2) Environments and Release Stages
### 2.1 Recommended Environments
- `local-dev`
  - à¹ƒà¸Šà¹‰ `AUTH_MODE=dev`
  - à¹ƒà¸Šà¹‰ dev identity à¸ˆà¸²à¸ config
  - à¹ƒà¸Šà¹‰à¸ªà¸³à¸«à¸£à¸±à¸šà¸žà¸±à¸’à¸™à¸²à¹à¸¥à¸° integration tests à¸‚à¸±à¹‰à¸™à¸•à¹‰à¸™
- `test`
  - à¹ƒà¸Šà¹‰ `AUTH_MODE=entra`
  - à¹ƒà¸Šà¹‰à¸—à¸”à¸ªà¸­à¸š flow à¹à¸¥à¸° smoke tests à¸«à¸¥à¸±à¸‡ merge
- `staging`
  - à¹ƒà¸Šà¹‰ `AUTH_MODE=entra`
  - à¹ƒà¸Šà¹‰à¸—à¸”à¸ªà¸­à¸š Entra login, E2E, failure injection, performance baseline
- `production`
  - à¹ƒà¸Šà¹‰ `AUTH_MODE=entra`
  - à¹ƒà¸Šà¹‰à¸ªà¸³à¸«à¸£à¸±à¸šà¸‡à¸²à¸™à¸ˆà¸£à¸´à¸‡

### 2.2 Promotion Rules
- à¸«à¹‰à¸²à¸¡ promote build à¸—à¸µà¹ˆà¸¢à¸±à¸‡à¹„à¸¡à¹ˆà¸œà¹ˆà¸²à¸™ contract verification
- à¸«à¹‰à¸²à¸¡à¹€à¸›à¸´à¸” `AUTH_MODE=dev` à¹ƒà¸™ `test`, `staging`, à¸«à¸£à¸·à¸­ `production`
- schema migration à¸•à¹‰à¸­à¸‡ backward-compatible à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢ 1 deployment step
- model à¸—à¸µà¹ˆà¸ˆà¸° activate à¹ƒà¸™ `staging` à¸«à¸£à¸·à¸­ `production` à¸•à¹‰à¸­à¸‡à¸œà¹ˆà¸²à¸™ verification à¸•à¸²à¸¡ [verification.md](/D:/VET-PathoAI-AILocal/docs/02-Verification/verification.md)
- release à¸—à¸¸à¸à¸„à¸£à¸±à¹‰à¸‡à¸•à¹‰à¸­à¸‡à¸¡à¸µ rollback plan à¸‚à¸­à¸‡ app config, DB migration, à¹à¸¥à¸° model activation

## 3) SLO / SLA
### 3.1 User-facing API Targets
- `GET /api/v1/health` à¹à¸¥à¸° `GET /api/v1/ready`
  - target availability >= 99.9%
- `GET /api/v1/models`
  - p95 latency <= 500 ms
- `POST /api/v1/uploads`
  - response à¹€à¸£à¸´à¹ˆà¸¡à¸•à¹‰à¸™à¸•à¹‰à¸­à¸‡à¹„à¸¡à¹ˆ timeout à¹ƒà¸™à¸à¸£à¸“à¸µà¹„à¸Ÿà¸¥à¹Œà¸­à¸¢à¸¹à¹ˆà¹ƒà¸™à¸‚à¸™à¸²à¸”à¸—à¸µà¹ˆà¸£à¸°à¸šà¸šà¸£à¸­à¸‡à¸£à¸±à¸š
- `POST /api/v1/predictions/jobs`
  - p95 latency <= 1000 ms à¸ªà¸³à¸«à¸£à¸±à¸šà¸à¸²à¸£à¸ªà¸£à¹‰à¸²à¸‡ job à¹à¸¥à¸° publish queue message

### 3.2 Async Inference Targets
- job à¸•à¹‰à¸­à¸‡à¸–à¸¹à¸ publish à¹€à¸‚à¹‰à¸² queue à¹„à¸”à¹‰à¸ªà¸³à¹€à¸£à¹‡à¸ˆà¸«à¸¥à¸±à¸‡ submit request
- worker à¸•à¹‰à¸­à¸‡à¹€à¸£à¸´à¹ˆà¸¡ consume à¸‡à¸²à¸™à¸ à¸²à¸¢à¹ƒà¸™ SLA à¸ à¸²à¸¢à¹ƒà¸™à¸‚à¸­à¸‡à¸£à¸°à¸šà¸š
- queue depth à¸•à¹‰à¸­à¸‡à¹„à¸¡à¹ˆà¹€à¸•à¸´à¸šà¹‚à¸•à¸•à¹ˆà¸­à¹€à¸™à¸·à¹ˆà¸­à¸‡à¹‚à¸”à¸¢à¹„à¸¡à¹ˆà¸¡à¸µ worker activity
- DLQ rate à¸•à¹‰à¸­à¸‡à¸•à¹ˆà¸³à¹à¸¥à¸°à¸¡à¸µà¸à¸²à¸£ review à¸•à¸²à¸¡ cadence

## 4) Observability
### 4.1 Correlation and Traceability
- à¸—à¸¸à¸ request à¹à¸¥à¸° event à¸•à¹‰à¸­à¸‡à¸¡à¸µ `correlation_id`
- à¸—à¸¸à¸ job/task logs à¸•à¹‰à¸­à¸‡ trace à¸à¸¥à¸±à¸šà¹„à¸›à¸«à¸²:
  - `job_id`
  - `task_id`
  - `image_id`
  - `model_key`
  - `sub`
  - `role`
  - `auth_mode`
- à¸«à¹‰à¸²à¸¡ log bearer token à¸”à¸´à¸š
- à¸«à¹‰à¸²à¸¡ log binary image payload à¸¥à¸‡ application logs

### 4.2 Minimum Dashboards
- `API Overview`
  - request count
  - error rate
  - p95 latency
  - auth failures
- `Upload Pipeline`
  - upload throughput
  - invalid file rate
  - storage write failures
- `Prediction Queue`
  - queue depth
  - retry queue depth
  - DLQ depth
  - publish/consume rates
- `Inference Worker`
  - active workers
  - task success/failure rate
  - average task duration
  - model-level error distribution
- `Database`
  - connection count
  - slow queries
  - lock waits
  - disk usage growth

### 4.3 Minimum Alerts
- API 5xx error rate à¸ªà¸¹à¸‡à¸à¸§à¹ˆà¸²à¸„à¹ˆà¸²à¸à¸³à¸«à¸™à¸”
- login/token validation failures à¸ªà¸¹à¸‡à¸œà¸´à¸”à¸›à¸à¸•à¸´
- queue depth à¹‚à¸•à¸•à¹ˆà¸­à¹€à¸™à¸·à¹ˆà¸­à¸‡à¹€à¸à¸´à¸™ threshold
- DLQ à¸¡à¸µ message à¹ƒà¸«à¸¡à¹ˆà¹€à¸à¸´à¸™ threshold
- worker à¹„à¸¡à¹ˆà¸¡à¸µ heartbeat à¸«à¸£à¸·à¸­ consume rate à¹€à¸›à¹‡à¸™ 0 à¸œà¸´à¸”à¸›à¸à¸•à¸´
- PostgreSQL connection saturation
- object storage read/write failures à¸•à¹ˆà¸­à¹€à¸™à¸·à¹ˆà¸­à¸‡

## 5) Core Runbooks
### 5.1 Incident Triage Checklist
1. à¸£à¸°à¸šà¸¸à¸­à¸²à¸à¸²à¸£à¸«à¸¥à¸±à¸à¸§à¹ˆà¸²à¹€à¸›à¹‡à¸™ `login`, `upload`, `submit`, `queue`, `worker`, `database`, à¸«à¸£à¸·à¸­ `result retrieval`
2. à¸•à¸£à¸§à¸ˆ `correlation_id`, `job_id`, `task_id`, à¹à¸¥à¸°à¸Šà¹ˆà¸§à¸‡à¹€à¸§à¸¥à¸²à¸—à¸µà¹ˆà¹€à¸à¸´à¸”à¹€à¸«à¸•à¸¸
3. à¸”à¸¹ dashboard à¹à¸¥à¸° logs à¸‚à¸­à¸‡ `web`, `api`, `worker`, `queue`, `db`
4. à¹à¸¢à¸à¸§à¹ˆà¸²à¹€à¸›à¹‡à¸™ incident à¸£à¸°à¸”à¸±à¸š service à¹€à¸”à¸µà¸¢à¸§à¸«à¸£à¸·à¸­ cross-service
5. à¸–à¹‰à¸²à¹€à¸à¸µà¹ˆà¸¢à¸§à¸à¸±à¸š auth à¹ƒà¸«à¹‰à¹€à¸Šà¹‡à¸ `AUTH_MODE`, Entra metadata/JWKS reachability, à¹à¸¥à¸° role mapping
6. à¸–à¹‰à¸²à¹€à¸à¸µà¹ˆà¸¢à¸§à¸à¸±à¸š queue à¹ƒà¸«à¹‰à¹€à¸Šà¹‡à¸ queue depth, retry count, DLQ size, à¹à¸¥à¸° worker health
7. à¸–à¹‰à¸²à¹€à¸à¸µà¹ˆà¸¢à¸§à¸à¸±à¸š DB à¹ƒà¸«à¹‰à¹€à¸Šà¹‡à¸ connection saturation, locks, migration à¸¥à¹ˆà¸²à¸ªà¸¸à¸”, à¹à¸¥à¸° query latency
8. à¸•à¸±à¸”à¸ªà¸´à¸™à¹ƒà¸ˆ `mitigate`, `rollback`, `retry`, à¸«à¸£à¸·à¸­ `disable model`

### 5.2 Login Failure Runbook
- à¸•à¸£à¸§à¸ˆ environment à¸§à¹ˆà¸²à¸„à¸§à¸£à¹ƒà¸Šà¹‰ `AUTH_MODE=entra` à¸«à¸£à¸·à¸­ `AUTH_MODE=dev`
- à¸–à¹‰à¸²à¹€à¸›à¹‡à¸™ `staging/production`
  - à¸•à¸£à¸§à¸ˆ `ENTRA_ISSUER`, `ENTRA_CLIENT_ID`, `ENTRA_AUDIENCE`
  - à¸•à¸£à¸§à¸ˆ token validation logs
  - à¸•à¸£à¸§à¸ˆà¹€à¸§à¸¥à¸²à¸£à¸°à¸šà¸šà¹à¸¥à¸° token expiry skew
  - à¸•à¸£à¸§à¸ˆ role claim mapping
- à¸–à¹‰à¸²à¹€à¸›à¹‡à¸™ `local-dev`
  - à¸•à¸£à¸§à¸ˆ `AUTH_MODE=dev`
  - à¸•à¸£à¸§à¸ˆ `DEV_USER_SUB`, `DEV_USER_NAME`, `DEV_USER_ROLE`
  - à¸¢à¸·à¸™à¸¢à¸±à¸™à¸§à¹ˆà¸²à¹„à¸¡à¹ˆà¹ƒà¸Šà¹‰ config à¸Šà¸¸à¸” production

### 5.3 Upload Failure Runbook
- à¸•à¸£à¸§à¸ˆ validation errors à¹€à¸Šà¹ˆà¸™ file type, file count, file size
- à¸•à¸£à¸§à¸ˆ object storage write failures
- à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸²à¸¡à¸µ `upload_batch_id` à¸–à¸¹à¸à¸ªà¸£à¹‰à¸²à¸‡à¸«à¸£à¸·à¸­à¹„à¸¡à¹ˆ
- à¸–à¹‰à¸²à¸¡à¸µ partial write à¹ƒà¸«à¹‰à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸² cleanup policy à¸—à¸³à¸‡à¸²à¸™à¸–à¸¹à¸à¸•à¹‰à¸­à¸‡à¸«à¸£à¸·à¸­à¹„à¸¡à¹ˆ

### 5.4 Prediction Submit Failure Runbook
- à¸•à¸£à¸§à¸ˆ request auth context
- à¸•à¸£à¸§à¸ˆ model activation status
- à¸•à¸£à¸§à¸ˆ DB insert à¸‚à¸­à¸‡ `prediction_jobs` à¹à¸¥à¸° `prediction_tasks`
- à¸•à¸£à¸§à¸ˆ queue publish result
- à¸–à¹‰à¸² insert à¸ªà¸³à¹€à¸£à¹‡à¸ˆà¹à¸•à¹ˆ publish à¸¥à¹‰à¸¡à¹€à¸«à¸¥à¸§ à¹ƒà¸«à¹‰à¸•à¸£à¸§à¸ˆ compensating logic à¸«à¸£à¸·à¸­ retry policy

### 5.5 Result Retrieval Failure Runbook
- à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸² job à¸­à¸¢à¸¹à¹ˆà¸ªà¸–à¸²à¸™à¸° `queued`, `processing`, `completed`, à¸«à¸£à¸·à¸­ `failed`
- à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸²à¸¡à¸µ result records à¸„à¸£à¸šà¸«à¸£à¸·à¸­à¹„à¸¡à¹ˆ
- à¸•à¸£à¸§à¸ˆ ownership/role policy à¸«à¸²à¸à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸–à¸¹à¸à¸›à¸à¸´à¹€à¸ªà¸˜à¸à¸²à¸£à¹€à¸‚à¹‰à¸²à¸–à¸¶à¸‡

## 6) Async Processing Operations
### 6.1 Worker Health
- worker à¸—à¸¸à¸à¸•à¸±à¸§à¸•à¹‰à¸­à¸‡à¸¡à¸µ health signal à¸«à¸£à¸·à¸­ heartbeat
- worker à¸•à¹‰à¸­à¸‡à¸£à¸²à¸¢à¸‡à¸²à¸™ task success/failure metrics
- à¸«à¸²à¸ worker à¸•à¸²à¸¢à¸šà¹ˆà¸­à¸¢ à¹ƒà¸«à¹‰à¸”à¸¹ memory, model load time, à¹à¸¥à¸° storage latency

### 6.2 Model Loading Failures
- à¸•à¸£à¸§à¸ˆ model artifact path
- à¸•à¸£à¸§à¸ˆ model activation state à¹ƒà¸™ catalog
- à¸•à¸£à¸§à¸ˆ compatibility à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡ model artifact à¸à¸±à¸š runtime
- à¸«à¸²à¸ model à¹ƒà¸«à¸¡à¹ˆà¸¡à¸µ failure rate à¸ªà¸¹à¸‡ à¹ƒà¸«à¹‰ deactivate model à¹à¸¥à¸° rollback à¹„à¸› version à¸à¹ˆà¸­à¸™à¸«à¸™à¹‰à¸²

### 6.3 Partial Failure Policy
- batch à¸—à¸µà¹ˆà¸¡à¸µà¸šà¸²à¸‡à¸ à¸²à¸žà¸¥à¹‰à¸¡à¹€à¸«à¸¥à¸§à¸•à¹‰à¸­à¸‡à¸ˆà¸šà¸—à¸µà¹ˆ `partial_failed`
- end user à¸¢à¸±à¸‡à¸•à¹‰à¸­à¸‡à¸”à¸¹à¸œà¸¥à¸¥à¸±à¸žà¸˜à¹Œà¸‚à¸­à¸‡à¸ à¸²à¸žà¸—à¸µà¹ˆà¸ªà¸³à¹€à¸£à¹‡à¸ˆà¹„à¸”à¹‰
- operator/admin à¸•à¹‰à¸­à¸‡à¹€à¸«à¹‡à¸™ failed tasks à¹€à¸žà¸·à¹ˆà¸­à¸ªà¸±à¹ˆà¸‡ retry à¹„à¸”à¹‰

## 7) DLQ Operations
### 7.1 DLQ Review Cadence
- `local-dev`: review à¸•à¸²à¸¡à¸•à¹‰à¸­à¸‡à¸à¸²à¸£à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡à¸žà¸±à¸’à¸™à¸²
- `test/staging`: review à¸—à¸¸à¸à¸„à¸£à¸±à¹‰à¸‡à¸«à¸¥à¸±à¸‡ test run à¸«à¸£à¸·à¸­à¹€à¸¡à¸·à¹ˆà¸­ alert à¸—à¸³à¸‡à¸²à¸™
- `production`: review à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢à¸—à¸¸à¸à¸§à¸±à¸™ à¹à¸¥à¸°à¸—à¸¸à¸à¸„à¸£à¸±à¹‰à¸‡à¸—à¸µà¹ˆà¸¡à¸µ alert

### 7.2 Reprocess DLQ
- à¸¢à¸·à¸™à¸¢à¸±à¸™ root cause à¸à¹ˆà¸­à¸™ reprocess
- à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸² message schema à¸¢à¸±à¸‡ compatible
- à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸² model à¸—à¸µà¹ˆà¸­à¹‰à¸²à¸‡à¸–à¸¶à¸‡à¸¢à¸±à¸‡ active à¸«à¸£à¸·à¸­à¸¡à¸µ replacement policy
- à¹ƒà¸Šà¹‰ admin endpoint à¸«à¸£à¸·à¸­ ops tool à¸—à¸µà¹ˆà¸­à¸­à¸à¹à¸šà¸šà¸¡à¸²à¹€à¸‰à¸žà¸²à¸°
- à¸«à¹‰à¸²à¸¡ requeue à¹à¸šà¸š manual à¸ˆà¸³à¸™à¸§à¸™à¸¡à¸²à¸à¹‚à¸”à¸¢à¹„à¸¡à¹ˆà¸•à¸£à¸§à¸ˆ idempotency

### 7.3 DLQ Safety Rules
- message à¹ƒà¸™ DLQ à¸•à¹‰à¸­à¸‡à¹€à¸à¹‡à¸š `correlation_id`, `job_id`, `task_id`, `model_key`
- à¸•à¹‰à¸­à¸‡à¸¡à¸µà¸à¸²à¸£à¸šà¸±à¸™à¸—à¸¶à¸à¸§à¹ˆà¸²à¹ƒà¸„à¸£à¹€à¸›à¹‡à¸™à¸„à¸™à¸ªà¸±à¹ˆà¸‡ retry
- retry à¸•à¹‰à¸­à¸‡à¹„à¸¡à¹ˆà¸ªà¸£à¹‰à¸²à¸‡ duplicate successful result à¸ªà¸³à¸«à¸£à¸±à¸š `task_id` à¹€à¸”à¸´à¸¡

## 8) Scaling and Capacity Planning
### 8.1 Scale Strategy
- scale `web` à¹à¸¥à¸° `api` à¸•à¸²à¸¡ concurrent users à¹à¸¥à¸° request rate
- scale `Backend/workers/inference` à¸•à¸²à¸¡ queue depth à¹à¸¥à¸° task duration
- à¹à¸¢à¸ worker pools à¸•à¸²à¸¡ model class à¹„à¸”à¹‰à¸«à¸²à¸ model à¸šà¸²à¸‡à¸Šà¸¸à¸”à¹ƒà¸Šà¹‰à¸—à¸£à¸±à¸žà¸¢à¸²à¸à¸£à¸ªà¸¹à¸‡

### 8.2 Capacity Signals
- sustained queue depth growth
- worker CPU/GPU saturation
- average task duration à¹€à¸žà¸´à¹ˆà¸¡à¸‚à¸¶à¹‰à¸™à¸œà¸´à¸”à¸›à¸à¸•à¸´
- database connections à¸«à¸£à¸·à¸­ storage latency à¸ªà¸¹à¸‡à¸œà¸´à¸”à¸›à¸à¸•à¸´

### 8.3 Throttling Rules
- à¸ˆà¸³à¸à¸±à¸” upload request rate à¸•à¹ˆà¸­ user à¸«à¸²à¸à¸ˆà¸³à¹€à¸›à¹‡à¸™
- à¸ˆà¸³à¸à¸±à¸”à¸ˆà¸³à¸™à¸§à¸™à¹„à¸Ÿà¸¥à¹Œà¸•à¹ˆà¸­ batch à¸•à¸²à¸¡ policy
- à¸ˆà¸³à¸à¸±à¸” concurrent job submissions à¸•à¹ˆà¸­ principal à¸«à¸²à¸à¸£à¸°à¸šà¸šà¹€à¸£à¸´à¹ˆà¸¡à¸­à¸´à¹ˆà¸¡à¸•à¸±à¸§
- à¹ƒà¸Šà¹‰ backpressure à¹€à¸¡à¸·à¹ˆà¸­ queue depth à¹€à¸à¸´à¸™ threshold

## 9) Database Operations
### 9.1 Backups
- backup PostgreSQL à¸•à¸²à¸¡ cadence à¸—à¸µà¹ˆà¸ªà¸­à¸”à¸„à¸¥à¹‰à¸­à¸‡à¸à¸±à¸š RPO
- à¸—à¸”à¸ªà¸­à¸š restore à¸•à¸²à¸¡à¸£à¸­à¸š à¹„à¸¡à¹ˆà¹ƒà¸Šà¹ˆ backup à¸­à¸¢à¹ˆà¸²à¸‡à¹€à¸”à¸µà¸¢à¸§
- à¹€à¸à¹‡à¸š backup metadata à¹à¸¢à¸à¸ˆà¸²à¸ instance à¸«à¸¥à¸±à¸

### 9.2 Migrations
- migration à¸•à¹‰à¸­à¸‡ review à¸à¹ˆà¸­à¸™ deploy
- migration à¸—à¸µà¹ˆà¸à¸£à¸°à¸—à¸šà¸•à¸²à¸£à¸²à¸‡à¹ƒà¸«à¸à¹ˆà¸•à¹‰à¸­à¸‡à¸¡à¸µ rollout/rollback plan
- à¸–à¹‰à¸²à¸•à¹‰à¸­à¸‡à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™ contract-impacting schema à¸•à¹‰à¸­à¸‡ synchronize à¸à¸±à¸š `contract.md`

### 9.3 Data Integrity Checks
- à¸•à¸£à¸§à¸ˆ orphaned `prediction_tasks`
- à¸•à¸£à¸§à¸ˆ result records à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¸œà¸¹à¸à¸à¸±à¸š task
- à¸•à¸£à¸§à¸ˆ job status à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¸ªà¸­à¸”à¸„à¸¥à¹‰à¸­à¸‡à¸à¸±à¸š counts à¸‚à¸­à¸‡ tasks

## 10) Queue Operations
### 10.1 Queue Topology
- `prediction.task.created`
- `retry queue`
- `dead letter queue`
- optional completed/failed event stream à¸ªà¸³à¸«à¸£à¸±à¸š observability

### 10.2 Retry Policy
- retry à¹€à¸‰à¸žà¸²à¸° transient failures
- à¹ƒà¸Šà¹‰ capped retry count
- retry exhaustion à¸•à¹‰à¸­à¸‡à¸ªà¹ˆà¸‡à¹€à¸‚à¹‰à¸² DLQ
- permanent failures à¹€à¸Šà¹ˆà¸™ invalid model artifact à¹„à¸¡à¹ˆà¸„à¸§à¸£ retry à¹à¸šà¸šà¹„à¸¡à¹ˆà¸ˆà¸³à¸à¸±à¸”

### 10.3 Safety
- worker à¸•à¹‰à¸­à¸‡ idempotent à¸•à¸²à¸¡ `task_id`
- producer à¸•à¹‰à¸­à¸‡à¸ªà¹ˆà¸‡ required headers à¸„à¸£à¸šà¸•à¸²à¸¡ [contract.md](/D:/VET-PathoAI-AILocal/docs/04-Contract/contract.md)
- à¸«à¹‰à¸²à¸¡ purge queue à¹ƒà¸™ production à¹‚à¸”à¸¢à¹„à¸¡à¹ˆà¸¡à¸µ change approval

## 11) Object Storage Operations
### 11.1 Buckets / Prefixes
- `uploads/`
- `artifacts/` à¸ªà¸³à¸«à¸£à¸±à¸š optional output artifacts
- à¹à¸¢à¸ prefix à¸•à¸²à¸¡ environment à¹ƒà¸«à¹‰à¸Šà¸±à¸”à¹€à¸ˆà¸™

### 11.2 Lifecycle Policies
- raw uploads à¹€à¸à¹‡à¸šà¸•à¸²à¸¡ retention policy à¸—à¸µà¹ˆà¸à¸³à¸«à¸™à¸”
- artifacts à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¸ˆà¸³à¹€à¸›à¹‡à¸™à¸•à¹ˆà¸­à¸à¸²à¸£ audit à¹ƒà¸«à¹‰à¸¥à¸šà¸•à¸²à¸¡à¸­à¸²à¸¢à¸¸
- à¸•à¹‰à¸­à¸‡à¸¡à¸µ policy à¸ªà¸³à¸«à¸£à¸±à¸š cleanup orphaned files

### 11.3 Access Controls
- service accounts/credentials à¸•à¹‰à¸­à¸‡à¹à¸¢à¸à¸•à¸²à¸¡ service role
- à¸«à¹‰à¸²à¸¡à¹ƒà¸Šà¹‰ shared admin credential à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡ services
- local dev credential à¸•à¹‰à¸­à¸‡à¹„à¸¡à¹ˆ reuse à¸à¸±à¸š production

## 12) Security Operations
### 12.1 Guardrails
- `AUTH_MODE=dev` à¹ƒà¸Šà¹‰à¹„à¸”à¹‰à¹€à¸‰à¸žà¸²à¸° local development
- admin endpoints à¸•à¹‰à¸­à¸‡à¸¡à¸µ role check à¹€à¸ªà¸¡à¸­
- model activation/deactivation à¸•à¹‰à¸­à¸‡ audit à¹„à¸”à¹‰
- logs à¸•à¹‰à¸­à¸‡ mask à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸—à¸µà¹ˆà¸­à¹ˆà¸­à¸™à¹„à¸«à¸§

### 12.2 Secrets Management
- à¹€à¸à¹‡à¸š Entra config à¹à¸¥à¸° storage/DB credentials à¹ƒà¸™ secret manager à¸«à¸£à¸·à¸­ environment management à¸—à¸µà¹ˆà¹€à¸«à¸¡à¸²à¸°à¸ªà¸¡
- à¸«à¹‰à¸²à¸¡ hardcode secrets à¹ƒà¸™ source code
- rotate secrets à¸•à¸²à¸¡ cadence à¸‚à¸­à¸‡à¸­à¸‡à¸„à¹Œà¸à¸£

### 12.3 Vulnerability Management
- scan dependencies à¹à¸¥à¸° container images à¸•à¸²à¸¡à¸£à¸­à¸š release
- patch critical vulnerabilities à¸à¹ˆà¸­à¸™ promote à¹„à¸› production
- review auth library à¹à¸¥à¸° JWT validation dependencies à¹€à¸›à¹‡à¸™à¸žà¸´à¹€à¸¨à¸©

## 13) Quota and Cost Operations
### 13.1 Quota Types
- API request rate
- upload volume
- object storage usage
- queue throughput
- compute time à¸‚à¸­à¸‡ worker

### 13.2 Cost Guardrails
- à¸•à¸´à¸”à¸•à¸²à¸¡ cost à¸•à¹ˆà¸­ model à¹à¸¥à¸°à¸•à¹ˆà¸­ environment
- à¸•à¸±à¹‰à¸‡ threshold à¹à¸ˆà¹‰à¸‡à¹€à¸•à¸·à¸­à¸™à¹€à¸¡à¸·à¹ˆà¸­ queue backlog à¸—à¸³à¹ƒà¸«à¹‰ worker runtime à¸ªà¸¹à¸‡à¸œà¸´à¸”à¸›à¸à¸•à¸´
- review model à¸—à¸µà¹ˆà¸¡à¸µ inference cost à¸ªà¸¹à¸‡à¹à¸•à¹ˆ usage à¸•à¹ˆà¸³

### 13.3 Estimation
- à¸›à¸£à¸°à¹€à¸¡à¸´à¸™à¸ˆà¸²à¸:
  - à¸ˆà¸³à¸™à¸§à¸™à¸ à¸²à¸žà¸•à¹ˆà¸­à¸§à¸±à¸™
  - à¸‚à¸™à¸²à¸”à¹„à¸Ÿà¸¥à¹Œà¹€à¸‰à¸¥à¸µà¹ˆà¸¢
  - task duration à¸•à¹ˆà¸­ model
  - worker concurrency

## 14) Disaster Recovery and Business Continuity
### 14.1 DR Objectives
- à¸à¸³à¸«à¸™à¸” RPO à¸ªà¸³à¸«à¸£à¸±à¸š metadata à¹à¸¥à¸° results
- à¸à¸³à¸«à¸™à¸” RTO à¸ªà¸³à¸«à¸£à¸±à¸š API, queue, à¹à¸¥à¸° worker stack
- à¸à¸³à¸«à¸™à¸” model artifact recovery path à¹ƒà¸«à¹‰à¸Šà¸±à¸”à¹€à¸ˆà¸™

### 14.2 DR Playbook
- restore PostgreSQL à¸ˆà¸²à¸ backup à¸¥à¹ˆà¸²à¸ªà¸¸à¸”à¸—à¸µà¹ˆà¸œà¹ˆà¸²à¸™à¸à¸²à¸£à¸—à¸”à¸ªà¸­à¸š
- restore queue topology
- rehydrate object storage access
- validate model catalog consistency
- run smoke test:
  - login
  - upload
  - create prediction job
  - worker consumes task
  - results readable

## 15) Change Management
### 15.1 Rolling Updates
- deploy `web` à¹à¸¥à¸° `api` à¹à¸šà¸š rolling à¹„à¸”à¹‰à¸–à¹‰à¸² contract à¹„à¸¡à¹ˆà¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™
- deploy worker à¹à¸šà¸š rolling à¹„à¸”à¹‰à¸«à¸²à¸ queue schema à¸¢à¸±à¸‡ compatible
- model activation à¸„à¸§à¸£à¹à¸¢à¸à¸ˆà¸²à¸ code deploy

### 15.2 Backward Compatibility
- à¸–à¹‰à¸² endpoint response à¸«à¸£à¸·à¸­ event schema à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™ à¸•à¹‰à¸­à¸‡à¸­à¸±à¸›à¹€à¸”à¸• `contract.md` à¸à¹ˆà¸­à¸™
- à¸à¸²à¸£à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™ role semantics à¸«à¸£à¸·à¸­ claim mapping à¸•à¹‰à¸­à¸‡à¸–à¸·à¸­à¹€à¸›à¹‡à¸™ breaking operational change

## 16) On-call Cheatsheet
- login à¸žà¸±à¸‡:
  - à¸•à¸£à¸§à¸ˆ `AUTH_MODE`
  - à¸•à¸£à¸§à¸ˆ Entra issuer/audience/JWKS
  - à¸•à¸£à¸§à¸ˆ role mapping
- upload à¸žà¸±à¸‡:
  - à¸•à¸£à¸§à¸ˆ file validation
  - à¸•à¸£à¸§à¸ˆ object storage write
  - à¸•à¸£à¸§à¸ˆ upload metadata insert
- submit job à¸žà¸±à¸‡:
  - à¸•à¸£à¸§à¸ˆ model active
  - à¸•à¸£à¸§à¸ˆ DB insert
  - à¸•à¸£à¸§à¸ˆ queue publish
- result à¹„à¸¡à¹ˆà¸‚à¸¶à¹‰à¸™:
  - à¸•à¸£à¸§à¸ˆ job status
  - à¸•à¸£à¸§à¸ˆ worker logs
  - à¸•à¸£à¸§à¸ˆ result rows
- queue à¸„à¹‰à¸²à¸‡:
  - à¸•à¸£à¸§à¸ˆ consume rate
  - à¸•à¸£à¸§à¸ˆ worker health
  - à¸•à¸£à¸§à¸ˆ DLQ

## 17) Appendix - Minimum Operational Checklist (Go-live)
- [ ] `AUTH_MODE=dev` à¸–à¸¹à¸à¸›à¸´à¸”à¹ƒà¸™ `test`, `staging`, `production`
- [ ] Entra config à¸–à¸¹à¸à¸•à¹‰à¸­à¸‡à¹à¸¥à¸°à¸—à¸”à¸ªà¸­à¸š login à¹„à¸”à¹‰
- [ ] health/readiness endpoints à¹ƒà¸Šà¹‰à¸‡à¸²à¸™à¹„à¸”à¹‰
- [ ] dashboards à¸‚à¸±à¹‰à¸™à¸•à¹ˆà¸³à¸¡à¸µà¸„à¸£à¸š
- [ ] alerts à¸‚à¸±à¹‰à¸™à¸•à¹ˆà¸³à¸¡à¸µà¸„à¸£à¸š
- [ ] backup/restore test à¸œà¹ˆà¸²à¸™
- [ ] DLQ review process à¸¡à¸µ owner à¸Šà¸±à¸”à¹€à¸ˆà¸™
- [ ] admin retry flow à¸—à¸”à¸ªà¸­à¸šà¹à¸¥à¹‰à¸§
- [ ] model activation / rollback runbook à¸¡à¸µà¸„à¸£à¸š
- [ ] evidence à¸•à¸²à¸¡ [verification.md](/D:/VET-PathoAI-AILocal/docs/02-Verification/verification.md) à¸žà¸£à¹‰à¸­à¸¡à¸à¹ˆà¸­à¸™ go-live

