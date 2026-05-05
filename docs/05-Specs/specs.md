# VET-PathoAI Inference Web App - specs.md

> à¸ªà¸–à¸²à¸™à¸°: Draft
> à¸›à¸£à¸°à¹€à¸ à¸—: Implementation Specification
> à¸§à¸±à¸™à¸—à¸µà¹ˆ: 2026-05-04
> à¸­à¹‰à¸²à¸‡à¸­à¸´à¸‡: [contract.md](/D:/VET-PathoAI-AILocal/docs/04-Contract/contract.md), [blueprint.md](/D:/VET-PathoAI-AILocal/docs/00-Blueprint/blueprint.md), [requirements.md](/D:/VET-PathoAI-AILocal/docs/01-Requirements/requirements.md), [architecture.md](/D:/VET-PathoAI-AILocal/docs/03-Architecture/architecture.md)

à¹€à¸­à¸à¸ªà¸²à¸£à¸™à¸µà¹‰à¸­à¸˜à¸´à¸šà¸²à¸¢à¸£à¸²à¸¢à¸¥à¸°à¹€à¸­à¸µà¸¢à¸”à¹€à¸Šà¸´à¸‡ implementation à¸ªà¸³à¸«à¸£à¸±à¸šà¸—à¸µà¸¡ Dev, Infra, à¹à¸¥à¸° QA à¹€à¸žà¸·à¹ˆà¸­à¹ƒà¸«à¹‰à¹à¸•à¸à¸‡à¸²à¸™à¸¥à¸‡à¸¡à¸·à¸­à¸žà¸±à¸’à¸™à¸²à¹„à¸”à¹‰à¸ˆà¸£à¸´à¸‡ à¹‚à¸”à¸¢à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¸™à¸µà¹‰à¸£à¸­à¸‡à¸£à¸±à¸š `Microsoft Entra ID` à¸ªà¸³à¸«à¸£à¸±à¸š environment à¸ˆà¸£à¸´à¸‡ à¹à¸¥à¸° `Dev Mode` à¸ªà¸³à¸«à¸£à¸±à¸š local development à¸­à¸¢à¹ˆà¸²à¸‡à¹€à¸›à¹‡à¸™à¸—à¸²à¸‡à¸à¸²à¸£

---

## 0) Glossary
- `upload_batch_id`: à¸£à¸«à¸±à¸ªà¸­à¹‰à¸²à¸‡à¸­à¸´à¸‡à¸‚à¸­à¸‡à¸Šà¸¸à¸”à¹„à¸Ÿà¸¥à¹Œà¸—à¸µà¹ˆà¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸­à¸±à¸›à¹‚à¸«à¸¥à¸”à¹ƒà¸™à¸«à¸™à¸¶à¹ˆà¸‡à¸„à¸£à¸±à¹‰à¸‡
- `job_id`: à¸£à¸«à¸±à¸ªà¸‚à¸­à¸‡ prediction job à¸£à¸°à¸”à¸±à¸šà¸‡à¸²à¸™
- `task_id`: à¸£à¸«à¸±à¸ªà¸‚à¸­à¸‡à¸‡à¸²à¸™à¸¢à¹ˆà¸­à¸¢à¸•à¹ˆà¸­à¸ à¸²à¸ž
- `image_id`: à¸£à¸«à¸±à¸ªà¸‚à¸­à¸‡à¹„à¸Ÿà¸¥à¹Œà¸ à¸²à¸žà¹à¸•à¹ˆà¸¥à¸°à¸ à¸²à¸ž
- `model_key`: à¸Šà¸·à¹ˆà¸­à¸­à¹‰à¸²à¸‡à¸­à¸´à¸‡à¸‚à¸­à¸‡ model
- `model_version`: à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¸‚à¸­à¸‡ model à¸—à¸µà¹ˆà¹ƒà¸Šà¹‰à¸ˆà¸£à¸´à¸‡
- `raw_output`: à¸œà¸¥à¸¥à¸±à¸žà¸˜à¹Œà¸”à¸´à¸šà¹€à¸‰à¸žà¸²à¸° model
- `normalized_output`: à¸œà¸¥à¸¥à¸±à¸žà¸˜à¹Œà¸—à¸µà¹ˆà¸–à¸¹à¸à¹à¸›à¸¥à¸‡à¹ƒà¸«à¹‰à¸­à¸¢à¸¹à¹ˆà¹ƒà¸™ field à¸à¸¥à¸²à¸‡à¸‚à¸­à¸‡à¸£à¸°à¸šà¸š
- `auth_mode`: à¸„à¹ˆà¸² runtime à¸—à¸µà¹ˆà¸£à¸°à¸šà¸¸à¸§à¹ˆà¸² request à¸™à¸µà¹‰à¸–à¸¹à¸à¸¢à¸·à¸™à¸¢à¸±à¸™à¸•à¸±à¸§à¸•à¸™à¸”à¹‰à¸§à¸¢ `entra` à¸«à¸£à¸·à¸­ `dev`

## 1) Scope of This Spec
- à¸„à¸£à¸­à¸šà¸„à¸¥à¸¸à¸¡ Web App, Upload API, Prediction API, Queue, Inference Worker, Model Catalog, Results Store, à¹à¸¥à¸° Admin Ops baseline
- à¸„à¸£à¸­à¸šà¸„à¸¥à¸¸à¸¡ authentication à¹à¸¥à¸° authorization baseline à¸ªà¸³à¸«à¸£à¸±à¸š `Microsoft Entra ID` à¹à¸¥à¸° `Dev Mode`
- à¹„à¸¡à¹ˆà¸„à¸£à¸­à¸šà¸„à¸¥à¸¸à¸¡ model training pipeline
- à¹„à¸¡à¹ˆà¸„à¸£à¸­à¸šà¸„à¸¥à¸¸à¸¡ mobile clients

## 2) System Decomposition

### 2.1 Apps / Services / Workers
- `Frontend/web`
  - à¸«à¸™à¹‰à¸²à¸ˆà¸­ login, upload, model selection, status, results, à¹à¸¥à¸° admin view baseline
- `Backend/api`
  - API à¸ªà¸³à¸«à¸£à¸±à¸š auth-aware model listing, upload orchestration, job creation, status, results, à¹à¸¥à¸° admin actions
- `Backend/workers/inference`
  - worker à¸ªà¸³à¸«à¸£à¸±à¸š preprocess, inference, postprocess, à¹à¸¥à¸° persist result
- `libs/shared-types`
  - DTOs, enums, API/queue schemas
- `libs/shared-validation`
  - validation schemas à¸ªà¸³à¸«à¸£à¸±à¸š request à¹à¸¥à¸° event payload
- `libs/shared-config`
  - env parsing, runtime flags, limits
- `libs/auth`
  - token validation, claim mapping, role extraction, dev identity injection, auth guards

### 2.2 Shared Libraries
- shared status enums à¹€à¸Šà¹ˆà¸™ `queued`, `processing`, `completed`, `failed`, `partial_failed`
- shared error code catalog
- shared response envelope builder
- shared queue event schema definitions
- shared auth context type à¹€à¸Šà¹ˆà¸™ `AuthenticatedPrincipal`

## 3) End-to-End Data Flows

### 3.1 Upload and Submit Flow
```mermaid
sequenceDiagram
  participant U as User
  participant W as Web App
  participant IDP as Microsoft Entra ID
  participant UP as Upload API
  participant ST as Storage
  participant API as Prediction API
  participant DB as PostgreSQL
  participant MQ as Queue

  U->>W: à¹€à¸›à¸´à¸”à¸£à¸°à¸šà¸š
  W->>IDP: login redirect
  IDP-->>W: callback + token
  U->>W: à¹€à¸¥à¸·à¸­à¸à¹„à¸Ÿà¸¥à¹Œà¸«à¸£à¸·à¸­à¹‚à¸Ÿà¸¥à¹€à¸”à¸­à¸£à¹Œ
  W->>UP: POST /api/v1/uploads
  UP->>ST: à¸ˆà¸±à¸”à¹€à¸à¹‡à¸šà¹„à¸Ÿà¸¥à¹Œ
  UP->>DB: à¸šà¸±à¸™à¸—à¸¶à¸ upload batch + image metadata
  UP-->>W: upload_batch_id + files
  U->>W: à¹€à¸¥à¸·à¸­à¸ model à¹à¸¥à¸°à¸à¸” submit
  W->>API: POST /api/v1/predictions/jobs
  API->>DB: à¸šà¸±à¸™à¸—à¸¶à¸ prediction job
  API->>MQ: publish prediction.task.created
  API-->>W: job_id + status=queued
```

### 3.2 Inference Execution Flow
```mermaid
sequenceDiagram
  participant MQ as Queue
  participant WK as Inference Worker
  participant ST as Storage
  participant DB as PostgreSQL
  participant MC as Model Catalog

  MQ->>WK: prediction.task.created
  WK->>DB: mark task started
  WK->>MC: à¸­à¹ˆà¸²à¸™ model metadata
  WK->>ST: à¹‚à¸«à¸¥à¸”à¹„à¸Ÿà¸¥à¹Œà¸ à¸²à¸ž
  WK->>WK: preprocess + inference + postprocess
  WK->>DB: à¹€à¸‚à¸µà¸¢à¸™ prediction result
  WK->>DB: à¸­à¸±à¸›à¹€à¸”à¸• task/job status
  WK->>MQ: publish completed or failed event
```

### 3.3 Result Retrieval Flow
```mermaid
sequenceDiagram
  participant W as Web App
  participant API as Prediction API
  participant DB as PostgreSQL

  W->>API: GET /api/v1/predictions/jobs/{job_id}
  API->>DB: à¸­à¹ˆà¸²à¸™ job summary
  API-->>W: job status
  W->>API: GET /api/v1/predictions/jobs/{job_id}/results
  API->>DB: à¸­à¹ˆà¸²à¸™ results
  API-->>W: summary + per-image results
```

### 3.4 Local Development Auth Flow
```mermaid
sequenceDiagram
  participant D as Local Developer
  participant W as Web App
  participant API as Prediction API
  participant CFG as Runtime Config

  D->>W: à¹€à¸›à¸´à¸” local app
  W->>API: request with local session
  API->>CFG: read AUTH_MODE and DEV_USER_*
  CFG-->>API: dev identity
  API-->>W: authenticated as dev user
```

## 4) Job and Processing State Machine

### 4.1 Job Status
- `uploaded`
- `queued`
- `processing`
- `completed`
- `failed`
- `partial_failed`

### 4.2 Allowed Transitions
- `uploaded -> queued`
- `queued -> processing`
- `processing -> completed`
- `processing -> failed`
- `processing -> partial_failed`

### 4.3 Task Status
- `queued`
- `started`
- `completed`
- `failed`

## 5) Input Validation and Upload Policy

### 5.1 File Rules
- à¸­à¸™à¸¸à¸à¸²à¸•à¹€à¸‰à¸žà¸²à¸° `png`, `jpg`, `jpeg` à¹€à¸›à¹‡à¸™ baseline
- à¸ˆà¸³à¸à¸±à¸”à¸‚à¸™à¸²à¸”à¸•à¹ˆà¸­à¹„à¸Ÿà¸¥à¹Œ
- à¸ˆà¸³à¸à¸±à¸”à¸ˆà¸³à¸™à¸§à¸™à¹„à¸Ÿà¸¥à¹Œà¸•à¹ˆà¸­ batch
- à¸«à¹‰à¸²à¸¡ filename à¸—à¸µà¹ˆà¸¡à¸µ path separator à¸­à¸±à¸™à¸•à¸£à¸²à¸¢

### 5.2 Upload Batch Rules
- 1 upload request à¸•à¹‰à¸­à¸‡à¸¡à¸µà¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢ 1 à¹„à¸Ÿà¸¥à¹Œ
- à¸—à¸¸à¸à¹„à¸Ÿà¸¥à¹Œà¹ƒà¸™ batch à¸•à¹‰à¸­à¸‡à¸œà¹ˆà¸²à¸™ validation à¸à¹ˆà¸­à¸™à¸–à¸·à¸­à¸§à¹ˆà¸² upload à¸ªà¸³à¹€à¸£à¹‡à¸ˆ
- upload batch à¸•à¹‰à¸­à¸‡à¸–à¸¹à¸à¸œà¸¹à¸à¸à¸±à¸š principal à¸›à¸±à¸ˆà¸ˆà¸¸à¸šà¸±à¸™à¹€à¸ªà¸¡à¸­

### 5.3 Recommended MVP Policy
- à¸«à¸²à¸à¸¡à¸µà¹„à¸Ÿà¸¥à¹Œ invalid à¹ƒà¸™ request à¹€à¸”à¸µà¸¢à¸§ à¹ƒà¸«à¹‰ reject à¸—à¸±à¹‰à¸‡ request à¹€à¸žà¸·à¹ˆà¸­à¹ƒà¸«à¹‰ behavior à¸Šà¸±à¸”à¹€à¸ˆà¸™

## 6) Authentication Specification

### 6.1 Entra Mode
- `AUTH_MODE=entra`
- à¹ƒà¸Šà¹‰ OIDC/OAuth2 flow à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡ `Frontend/web` à¸à¸±à¸š `Microsoft Entra ID`
- API à¸•à¹‰à¸­à¸‡ validate:
  - issuer
  - audience
  - expiry
  - signature
- à¸£à¸°à¸šà¸šà¸•à¹‰à¸­à¸‡ map claims à¸ˆà¸²à¸ token à¹ƒà¸«à¹‰à¹„à¸”à¹‰à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢:
  - `sub`
  - `name` à¸«à¸£à¸·à¸­ `preferred_username`
  - `role`
- à¸«à¸²à¸à¹ƒà¸Šà¹‰ group claims à¹à¸—à¸™ app roles à¸•à¹‰à¸­à¸‡à¸¡à¸µ mapping layer à¸Šà¸±à¸”à¹€à¸ˆà¸™à¹ƒà¸™ `libs/auth`

### 6.2 Dev Mode
- `AUTH_MODE=dev`
- à¹ƒà¸Šà¹‰à¹„à¸”à¹‰à¹€à¸‰à¸žà¸²à¸° local development
- backend inject principal à¸ˆà¸²à¸ config:
  - `DEV_USER_SUB`
  - `DEV_USER_NAME`
  - `DEV_USER_ROLE`
- startup à¸‚à¸­à¸‡ API à¸•à¹‰à¸­à¸‡ fail à¸—à¸±à¸™à¸—à¸µ à¸«à¸²à¸à¸žà¸šà¸§à¹ˆà¸² `AUTH_MODE=dev` à¹ƒà¸™ environment à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¹ƒà¸Šà¹ˆ local

### 6.3 Recommended Environment Variables
```env
AUTH_MODE=entra
ENTRA_TENANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ENTRA_CLIENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
ENTRA_AUDIENCE=api://vet-pathoai
ENTRA_ISSUER=https://login.microsoftonline.com/<tenant-id>/v2.0
DEV_AUTH_ENABLED=false
DEV_USER_SUB=dev-user
DEV_USER_NAME=Local Developer
DEV_USER_ROLE=admin
```

### 6.4 Auth Middleware Responsibilities
- parse `Authorization` header à¹€à¸¡à¸·à¹ˆà¸­ `AUTH_MODE=entra`
- validate bearer token
- map claims à¹€à¸›à¹‡à¸™ internal principal
- inject dev principal à¹€à¸¡à¸·à¹ˆà¸­ `AUTH_MODE=dev`
- attach `principal` à¸¥à¸‡ request context
- block protected endpoint à¸«à¸²à¸ principal à¹„à¸¡à¹ˆà¸œà¹ˆà¸²à¸™ validation

### 6.5 Role Authorization Rules
- `end_user`
  - upload à¸ à¸²à¸ž
  - à¸ªà¸£à¹‰à¸²à¸‡ prediction job
  - à¸”à¸¹à¸ªà¸–à¸²à¸™à¸°à¹à¸¥à¸°à¸œà¸¥à¸¥à¸±à¸žà¸˜à¹Œà¸‚à¸­à¸‡à¸‡à¸²à¸™à¸•à¸±à¸§à¹€à¸­à¸‡
- `operator`
  - à¸”à¸¹à¸‡à¸²à¸™à¸¥à¹‰à¸¡à¹€à¸«à¸¥à¸§
  - retry à¸‡à¸²à¸™à¸—à¸µà¹ˆà¸¥à¹‰à¸¡à¹€à¸«à¸¥à¸§
  - à¸”à¸¹ operational views
- `admin`
  - à¸—à¸³à¹„à¸”à¹‰à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”à¸‚à¸­à¸‡ `operator`
  - à¸›à¸£à¸±à¸š model activation
  - à¸”à¸¹ admin configuration views

## 7) Model Selection Specification

### 7.1 Model Catalog Rules
- frontend à¹€à¸£à¸µà¸¢à¸à¹€à¸‰à¸žà¸²à¸° active models
- `model_key` à¹€à¸›à¹‡à¸™ identifier à¸«à¸¥à¸±à¸
- `model_version` à¸£à¸°à¸šà¸¸ artifact à¸—à¸µà¹ˆà¹ƒà¸Šà¹‰à¸ˆà¸£à¸´à¸‡

### 7.2 Validation Rules
- à¸–à¹‰à¸²à¹„à¸¡à¹ˆà¸ªà¹ˆà¸‡ `model_version` à¸£à¸°à¸šà¸šà¹ƒà¸Šà¹‰ default active version à¸‚à¸­à¸‡ `model_key`
- à¸–à¹‰à¸²à¸ªà¹ˆà¸‡ `model_version` à¸¡à¸² à¸•à¹‰à¸­à¸‡à¸•à¸£à¸‡à¸à¸±à¸š `model_key`
- model à¸—à¸µà¹ˆ inactive à¸«à¸£à¸·à¸­ deprecated à¸«à¹‰à¸²à¸¡à¹ƒà¸Šà¹‰à¸ªà¸£à¹‰à¸²à¸‡à¸‡à¸²à¸™à¹ƒà¸«à¸¡à¹ˆ

## 8) Result Normalization Specification

### 8.1 Normalized Fields
- `prediction_label`
- `confidence`
- `status`
- `raw_output`
- `model_key`
- `model_version`
- `image_id`
- `task_id`

### 8.2 Model-specific Output
- field à¹€à¸‰à¸žà¸²à¸° model à¹€à¸à¹‡à¸šà¹„à¸§à¹‰à¹ƒà¸™ `raw_output`
- frontend à¹ƒà¸Šà¹‰ normalized fields à¹€à¸›à¹‡à¸™à¸«à¸¥à¸±à¸
- à¸«à¸²à¸à¸¡à¸µ visualization output à¹ƒà¸«à¹‰à¹€à¸à¹‡à¸šà¹€à¸›à¹‡à¸™ artifact URI à¹€à¸žà¸´à¹ˆà¸¡à¹„à¸”à¹‰

## 9) Queue and Worker Specification

### 9.1 Queue Message Shape
- headers à¸•à¸²à¸¡ `contract.md`
- body à¹ƒà¸Šà¹‰ standard envelope à¸žà¸£à¹‰à¸­à¸¡ `event`, `payload`, `meta`

### 9.2 Worker Responsibilities
- validate payload à¸à¹ˆà¸­à¸™à¹€à¸£à¸´à¹ˆà¸¡à¸‡à¸²à¸™
- à¸”à¸¶à¸‡à¹„à¸Ÿà¸¥à¹Œà¸ˆà¸²à¸ storage
- à¹‚à¸«à¸¥à¸” model artifact
- preprocess input
- execute inference
- normalize output
- persist result
- update task status

### 9.3 Worker Failure Handling
- transient errors à¹€à¸Šà¹ˆà¸™ network/storage timeout à¹ƒà¸«à¹‰ retry à¹„à¸”à¹‰
- permanent errors à¹€à¸Šà¹ˆà¸™ invalid model artifact à¹ƒà¸«à¹‰ mark failed à¹à¸¥à¸°à¹€à¸‚à¹‰à¸² DLQ à¸•à¸²à¸¡ policy
- result persistence à¸•à¹‰à¸­à¸‡ atomic à¸žà¸­à¸—à¸µà¹ˆà¸ˆà¸°à¹„à¸¡à¹ˆà¸ªà¸£à¹‰à¸²à¸‡ state à¸„à¸£à¸¶à¹ˆà¸‡à¸à¸¥à¸²à¸‡à¸—à¸µà¹ˆà¸­à¹ˆà¸²à¸™à¹à¸¥à¹‰à¸§à¸ªà¸±à¸šà¸ªà¸™

### 9.4 Idempotency
- à¹ƒà¸Šà¹‰ `task_id` à¹€à¸›à¹‡à¸™à¸•à¸±à¸§à¸„à¸¸à¸¡ idempotency
- worker à¸•à¹‰à¸­à¸‡à¹€à¸Šà¹‡à¸à¸à¹ˆà¸­à¸™à¹€à¸‚à¸µà¸¢à¸™à¸œà¸¥à¸§à¹ˆà¸²à¸¡à¸µ successful result à¸ªà¸³à¸«à¸£à¸±à¸š task à¸™à¸µà¹‰à¹à¸¥à¹‰à¸§à¸«à¸£à¸·à¸­à¸¢à¸±à¸‡

## 10) API Implementation Specification

### 10.1 GET `/api/v1/auth/me`
- require authenticated principal
- return `sub`, `name`, `role`, `auth_mode`

### 10.2 GET `/api/v1/models`
- require authenticated principal
- à¸­à¹ˆà¸²à¸™à¸ˆà¸²à¸ model catalog
- filter à¹€à¸‰à¸žà¸²à¸° active

### 10.3 POST `/api/v1/uploads`
- require authenticated principal
- à¸£à¸±à¸š `multipart/form-data`
- validate files
- à¸ªà¸£à¹‰à¸²à¸‡ `upload_batch_id`
- store files
- persist image metadata
- persist owner identity

### 10.4 POST `/api/v1/predictions/jobs`
- require authenticated principal
- validate `upload_batch_id`
- validate `model_key` à¹à¸¥à¸° `model_version`
- create `job_id`
- create per-image `task_id`
- persist `submitted_by`, `submitted_by_role`, `auth_mode`
- publish queue events

### 10.5 GET `/api/v1/predictions/jobs/{job_id}`
- require authenticated principal
- aggregate task statuses
- enforce ownership or role policy

### 10.6 GET `/api/v1/predictions/jobs/{job_id}/results`
- require authenticated principal
- return summary à¹à¸¥à¸° results list
- support complete à¸«à¸£à¸·à¸­ partial results policy à¸•à¸²à¸¡ implementation

### 10.7 Admin Endpoints
- require authenticated principal
- require role `operator` à¸«à¸£à¸·à¸­ `admin` à¸•à¸²à¸¡ endpoint

## 11) Database Specification

### 11.1 Core Tables
- `models`
- `model_versions`
- `upload_batches`
- `uploaded_images`
- `prediction_jobs`
- `prediction_tasks`
- `prediction_results`
- `job_events`

### 11.2 Baseline DDL
```sql
create table upload_batches (
  batch_id varchar(64) primary key,
  uploaded_by varchar(128),
  uploaded_by_role varchar(64),
  auth_mode varchar(16) not null,
  total_images integer not null,
  status varchar(32) not null,
  created_at timestamptz not null default now()
);

create table uploaded_images (
  image_id varchar(64) primary key,
  batch_id varchar(64) not null references upload_batches(batch_id),
  original_name text not null,
  storage_uri text not null,
  checksum varchar(128),
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create table prediction_jobs (
  job_id varchar(64) primary key,
  batch_id varchar(64) not null references upload_batches(batch_id),
  model_key varchar(128) not null,
  model_version varchar(64) not null,
  status varchar(32) not null,
  submitted_by varchar(128),
  submitted_by_role varchar(64),
  auth_mode varchar(16) not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table prediction_tasks (
  task_id varchar(64) primary key,
  job_id varchar(64) not null references prediction_jobs(job_id),
  image_id varchar(64) not null references uploaded_images(image_id),
  status varchar(32) not null,
  retry_count integer not null default 0,
  started_at timestamptz,
  completed_at timestamptz
);

create table prediction_results (
  result_id bigserial primary key,
  task_id varchar(64) not null references prediction_tasks(task_id),
  job_id varchar(64) not null references prediction_jobs(job_id),
  image_id varchar(64) not null references uploaded_images(image_id),
  prediction_label varchar(256),
  confidence numeric(6,5),
  raw_output jsonb,
  created_at timestamptz not null default now()
);
```

## 12) Observability and Logging

### 12.1 Structured Logs
à¸—à¸¸à¸ service à¸„à¸§à¸£ log à¸­à¸¢à¹ˆà¸²à¸‡à¸™à¹‰à¸­à¸¢:
- `correlation_id`
- `job_id`
- `task_id`
- `sub`
- `role`
- `auth_mode`
- `model_key`
- `status`

### 12.2 Sensitive Data Policy
- à¸«à¹‰à¸²à¸¡ log raw bearer token
- à¸«à¹‰à¸²à¸¡ log à¹„à¸Ÿà¸¥à¹Œà¸ à¸²à¸žà¸—à¸±à¹‰à¸‡à¸à¹‰à¸­à¸™à¸¥à¸‡ application log
- log identity à¹€à¸—à¹ˆà¸²à¸—à¸µà¹ˆà¸ˆà¸³à¹€à¸›à¹‡à¸™à¸•à¹ˆà¸­ trace à¹à¸¥à¸° audit

## 13) Security and Environment Policy

### 13.1 Startup Guard
- API à¸•à¹‰à¸­à¸‡ fail startup à¸«à¸²à¸:
  - `AUTH_MODE=dev` à¹à¸¥à¸° environment à¹„à¸¡à¹ˆà¹ƒà¸Šà¹ˆ local
  - à¸‚à¸²à¸” Entra configuration à¸—à¸µà¹ˆà¸ˆà¸³à¹€à¸›à¹‡à¸™à¹ƒà¸™ `AUTH_MODE=entra`

### 13.2 Authorization Guard
- owner-based access à¹€à¸›à¹‡à¸™ baseline à¸ªà¸³à¸«à¸£à¸±à¸š end user
- elevated roles à¹ƒà¸Šà¹‰à¸ªà¸³à¸«à¸£à¸±à¸š admin/ops actions à¹€à¸—à¹ˆà¸²à¸™à¸±à¹‰à¸™

### 13.3 Token Handling
- validate signature à¸ˆà¸²à¸ trusted JWKS source
- check issuer à¹à¸¥à¸° audience à¸—à¸¸à¸à¸„à¸£à¸±à¹‰à¸‡
- enforce token expiry

## 14) UI Baseline

### 14.1 Web App Screens
- Login / session bootstrap
- Upload images
- Model selection
- Job status
- Results summary
- Per-image result details

### 14.2 Admin Screens
- Failed jobs list
- Retry action
- Model activation status

## 15) Acceptance Checklist
- à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰ login à¸œà¹ˆà¸²à¸™ Microsoft Entra ID à¹„à¸”à¹‰à¹ƒà¸™ environment à¸ˆà¸£à¸´à¸‡
- local developer à¹ƒà¸Šà¹‰ `AUTH_MODE=dev` à¹„à¸”à¹‰à¹€à¸‰à¸žà¸²à¸° local
- protected endpoints à¸›à¸à¸´à¹€à¸ªà¸˜ request à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¸¡à¸µ auth à¸«à¸£à¸·à¸­ role à¹„à¸¡à¹ˆà¸žà¸­
- upload à¸ à¸²à¸žà¹€à¸”à¸µà¹ˆà¸¢à¸§à¹à¸¥à¸°à¸«à¸¥à¸²à¸¢à¸ à¸²à¸žà¸—à¸³à¸‡à¸²à¸™à¹„à¸”à¹‰
- à¹€à¸¥à¸·à¸­à¸ model à¹à¸¥à¹‰à¸§à¸ªà¸£à¹‰à¸²à¸‡ prediction job à¹„à¸”à¹‰
- worker à¸›à¸£à¸°à¸¡à¸§à¸¥à¸œà¸¥ task à¹à¸¥à¸°à¸šà¸±à¸™à¸—à¸¶à¸à¸œà¸¥à¸¥à¸±à¸žà¸˜à¹Œà¹„à¸”à¹‰
- job status à¹à¸¥à¸° results endpoint à¸ªà¸­à¸”à¸„à¸¥à¹‰à¸­à¸‡à¸à¸±à¸š contract
- retry à¹à¸¥à¸° DLQ flow à¸—à¸³à¸‡à¸²à¸™à¹„à¸”à¹‰à¸•à¸²à¸¡ policy
- logging à¸¡à¸µ `correlation_id`, `sub`, `role`, `auth_mode`

