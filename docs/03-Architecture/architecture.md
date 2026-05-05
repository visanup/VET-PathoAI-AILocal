# VET-PathoAI Inference Web App — Architecture

> สถานะ: Draft (ใช้เป็น Architecture Baseline สำหรับ Dev / Infra / QA)
> วันที่: 2026-05-04
> อ้างอิง: `../00-Blueprint/blueprint.md`, `../01-Requirements/requirements.md`

---

## 0) TL;DR
สถาปัตยกรรมของระบบนี้ใช้แนวทาง asynchronous inference pipeline โดยแยก Web UI, identity integration, API orchestration, queue, inference workers และ result storage ออกจากกันอย่างชัดเจน เป้าหมายคือให้ผู้ใช้ส่งงาน prediction ได้เร็ว ติดตามสถานะได้ง่าย ให้ฝั่ง compute scale แยกจากฝั่ง web ได้โดยไม่ชนกัน และให้ staging/production ใช้ Microsoft Entra ID ส่วน local development ใช้ Dev Mode ที่จำกัดขอบเขต

## 1) Scope & Non-goals
### 1.1 Scope
- อัปโหลดภาพเดี่ยวและหลายภาพจาก 1 โฟลเดอร์
- เลือก model ก่อน submit
- login ผ่าน Microsoft Entra ID ใน staging/production
- Dev Mode สำหรับ local development
- สร้าง job และ child task
- ประมวลผลภาพผ่าน worker
- แสดงสถานะและผลลัพธ์ผ่าน API/Web UI
- รองรับ retry และ DLQ

### 1.2 Non-goals (ใน MVP)
- train model ในระบบนี้
- model auto-selection
- human review workflow แบบสมบูรณ์
- advanced RBAC และ billing

## 2) Architecture Principles
1. API ต้องตอบกลับเร็วและไม่ผูกกับเวลาประมวลผลของ model
2. 1 งาน batch ต้องแตกเป็นหลาย image tasks เพื่อ scale ได้จริง
3. Model serving ต้องเป็นส่วนที่แยก scale และ isolate failure ได้
4. ทุกผลลัพธ์ต้อง trace ย้อนกลับถึง model version และ source image ได้
5. Failure ของบางภาพต้องไม่ทำให้ทั้งระบบล้มตาม หากจัดการเป็น partial failure ได้
6. Authentication ใน environment จริงต้องผูกกับ Microsoft Entra ID ส่วน Dev Mode ต้องจำกัดเฉพาะ local

## 3) System Context (C4: Context)
### Actors
- End User
- Admin / Operator
- Developer / Ops
- Local Developer

### External Dependencies
- Microsoft Entra ID (Azure AD เดิม) สำหรับ authentication ใน staging/production
- Object Storage สำหรับเก็บภาพและ output artifacts
- PostgreSQL สำหรับ metadata และผลลัพธ์
- Message Broker / Queue เช่น RabbitMQ
- Runtime environment สำหรับ model inference เช่น CPU/GPU workers

## 4) High-Level Logical Architecture (C4: Container)
### 4.1 Container View (System Boundary)
```mermaid
flowchart LR
  U["User"] --> W["Web App"]
  O["Admin / Ops"] --> A["Prediction API / Gateway"]
  D["Local Developer"] -.-> DEV["Dev Auth Mode (local only)"]
  W --> IDP["Microsoft Entra ID"]
  W --> A
  W --> F["Upload Service"]
  F --> S["Object Storage"]
  A --> DB["PostgreSQL"]
  A --> MQ["Job Queue"]
  MQ --> I["Inference Worker Pool"]
  I --> MC["Model Catalog"]
  I --> S
  I --> DB
  A --> IDP
  DEV -.-> A
```

### 4.2 Container Catalog
| Container | Type | Tech Stack | Responsibilities | Reads/Writes |
|---|---|---|---|---|
| Web App | Frontend | Next.js / React | Login UI, upload UI, model selection, status/result screens | Read APIs, temporary client state |
| Microsoft Entra ID | External IdP | OIDC / OAuth2 | Authenticate users and issue tokens | Token issuance |
| Dev Auth Mode | Local-only auth provider | App config | Provide dev identity for local development | Dev identity context |
| Upload Service | API | Node.js / TS or Python | Receive files, validate basic metadata, write storage refs | Write object storage, write upload metadata |
| Prediction API / Gateway | API | Node.js / TS or Python | Validate token or dev identity, create jobs, publish queue messages, expose status and result APIs | Read/write PostgreSQL, publish queue |
| Job Queue | Broker | RabbitMQ or equivalent | Buffer and distribute prediction tasks | Read/write queue messages |
| Inference Worker Pool | Worker | Python | Preprocess, load model, run inference, persist results | Read queue, read storage, read model catalog, write DB |
| Model Catalog | Data service / table set | PostgreSQL | Store active models and versions | Read/write model metadata |
| Results Store | Data store | PostgreSQL + optional object storage | Store per-image and per-job outputs | Read/write prediction result data |
| Admin / Ops View | Web / Internal UI | Same frontend or internal page | Retry, inspect failed jobs, inspect health | Read APIs, trigger admin actions |

### 4.3 Core Interaction Paths
1. Authentication path: User → Web App → Microsoft Entra ID → Web App → Prediction API
2. Upload path: User → Web App → Upload Service → Object Storage
3. Prediction submit path: User → Web App → Prediction API → PostgreSQL → Queue
4. Execution path: Queue → Inference Worker → Model Catalog + Object Storage → PostgreSQL
5. Result retrieval path: Web App → Prediction API → PostgreSQL
6. Ops path: Admin → Admin View → API → DLQ / Retry control
7. Local development path: Developer → Web App/API in `AUTH_MODE=dev` → static or mock dev identity

### 4.4 Trust Boundaries & Security Gates
- Boundary 1: Browser to API ต้องผ่าน Microsoft Entra ID token validation หรือ Dev Mode policy สำหรับ local
- Boundary 2: Upload Service to Storage ต้อง sanitize filename และ validate file type
- Boundary 3: Internal Queue และ Worker ต้องเป็น internal-only network path
- Boundary 4: Admin operations ต้องแยกสิทธิ์จาก end user actions
- Boundary 5: Dev Mode ต้องถูกบล็อกใน staging/production

### 4.5 Protocols, Contracts, and Consistency Model
- Frontend ↔ Microsoft Entra ID ใช้ OIDC/OAuth2
- Frontend ↔ API ใช้ HTTPS + JSON + Bearer Token
- Upload อาจใช้ multipart upload หรือ signed URL flow
- API ↔ Queue ใช้ AMQP event contracts
- Worker ↔ DB ใช้ transactional updates สำหรับ task state และ result persistence
- consistency model เป็น eventual consistency ระหว่าง submit request กับ final result

### 4.6 Container-to-Container Relationship Matrix
| From | To | Protocol | Direction | Purpose |
|---|---|---|---|---|
| Web App | Microsoft Entra ID | OIDC/OAuth2 | Redirect/Callback | User login and token acquisition |
| Web App | Upload Service | HTTPS | Request/Response | Upload image files |
| Web App | Prediction API | HTTPS | Request/Response | Create job, check status, read results |
| Prediction API | Microsoft Entra ID | OIDC metadata / JWKS | Read | Token validation and issuer trust |
| Upload Service | Object Storage | SDK / HTTPS | Write | Store uploaded files |
| Prediction API | PostgreSQL | SQL | Read/Write | Persist job metadata |
| Prediction API | Job Queue | AMQP | Publish | Dispatch prediction tasks |
| Inference Worker | Job Queue | AMQP | Consume | Pull tasks |
| Inference Worker | Object Storage | SDK / HTTPS | Read | Load uploaded image |
| Inference Worker | PostgreSQL | SQL | Read/Write | Read model metadata, write results |
| Dev Auth Mode | Prediction API | In-process config | Internal | Inject local dev identity |
| Admin View | Prediction API | HTTPS | Request/Response | Retry / inspect operations |

### 4.7 Scalability & Failure Isolation by Container
- Web App scale ตามจำนวนผู้ใช้งาน
- Upload Service scale ตาม upload throughput
- Prediction API scale ตาม request volume
- Inference Worker scale ตาม compute demand และ model cost
- Queue ทำหน้าที่ absorb spike และ isolate API จาก worker latency
- แยก worker pools ตาม model class ได้หากบาง model ใช้ทรัพยากรสูง

## 5) Component Responsibilities
### 5.1 Web App
- start login flow ผ่าน Microsoft Entra ID
- support Dev Mode login state สำหรับ local
- render upload form
- render model selector
- submit prediction requests
- poll status API
- render result summary และ per-image details

### 5.2 Upload Service
- validate file count และ file type
- store files
- create upload batch metadata
- return file references

### 5.3 Prediction API / Gateway
- validate Entra ID token
- support dev identity injection เมื่อ `AUTH_MODE=dev`
- enforce role checks
- validate model selection
- create jobs and tasks
- publish task messages
- aggregate job status
- expose result contract แบบ stable

### 5.4 Inference Worker
- consume image task
- load model artifact
- preprocess image
- execute inference
- normalize output
- persist task result

### 5.5 Model Catalog
- define allowed models
- define active/inactive/deprecated states
- attach input constraints และ artifact locations

### 5.6 Results Store
- persist output per image
- aggregate output per job
- support query by batch/job/model/status/time

### 5.7 Admin / Ops
- inspect failures
- retry failed tasks
- inspect queue health
- inspect model availability

## 6) Data Architecture
### 6.1 Storage
- PostgreSQL เป็น SSOT สำหรับ metadata, jobs, tasks, results, model catalog
- Object Storage ใช้เก็บ raw images และ optional output artifacts
- หากต้องเก็บ visualization files ให้เก็บ path อ้างอิงใน DB

### 6.2 Partitioning & Indexing
- index ตาม `job_id`, `batch_id`, `image_id`, `model_key`, `status`, `created_at`
- ใช้ composite index สำหรับ query ยอดนิยม เช่น `(batch_id, status)` หรือ `(job_id, image_id)`
- ถ้า prediction history โตมาก อาจ partition ตารางตามเวลา

### 6.3 Policy Enforcement
- model ที่ inactive ห้ามถูกใช้สร้าง job ใหม่
- file reference ต้องมาจาก upload flow ที่ผ่านการ validate เท่านั้น
- result records ต้องผูกกับ task record เสมอ
- Dev Mode ห้ามเปิดใช้งานนอก local development

## 7) Eventing & Queue Architecture
### 7.1 Exchanges / Routing
- Exchange กลางสำหรับ prediction events
- routing key แยกตาม lifecycle เช่น `prediction.task.created`, `prediction.task.completed`
- DLQ แยกต่างหากสำหรับ failed messages

### 7.2 Mandatory Message Headers
- `schema_version`
- `correlation_id`
- `job_id`
- `batch_id` ถ้ามี
- `image_id` ถ้ามี
- `model_key`
- `model_version`
- `retry_count`
- `initiated_by_sub`
- `initiated_by_role`

### 7.3 Delivery Semantics
- อย่างน้อย once delivery จาก broker
- worker ต้อง idempotent เพื่อรองรับ duplicate delivery
- API ไม่ควรถือว่าผลสำเร็จจนกว่าผลจะ persist ลง DB แล้ว

## 8) Job Lifecycle & State Machine
### 8.1 Suggested States
- `uploaded`
- `queued`
- `processing`
- `completed`
- `failed`
- `partial_failed`
- `cancelled` (future)

### 8.2 Invariants
- 1 task ต้องอ้างถึง 1 image และ 1 job เสมอ
- 1 result record ต้องอ้างถึง 1 task เสมอ
- batch จะเป็น `completed` ได้ก็ต่อเมื่อทุก task สำเร็จ
- batch จะเป็น `partial_failed` เมื่อมีทั้ง success และ failed tasks

## 9) Security Architecture
### 9.1 Network & Transport
- ใช้ HTTPS สำหรับ public/internal APIs ที่ exposed
- จำกัด queue, DB และ storage access อยู่ใน private network segment

### 9.2 Identity & Access Control
- Staging/production ใช้ Microsoft Entra ID เป็น identity provider หลัก
- End user เข้าถึงเฉพาะ upload / submit / status / result APIs
- Admin endpoints แยกสิทธิ์ชัดเจน
- Local development ใช้ `AUTH_MODE=dev` พร้อม dev role ที่กำหนดจาก config

### 9.3 File Safety
- validate file extension และ content type
- จำกัด file size และ file count
- sanitize filename

### 9.4 AI Output Guardrails
- ทุกผลลัพธ์ต้องติด label ว่าเป็น AI prediction
- ต้องเก็บ model version และ processing timestamp

### 9.5 Secrets
- ใช้ environment variables หรือ secrets manager
- ห้ามเก็บ credential ใน source code
- ค่า client secret หรือ issuer config ของ Microsoft Entra ID ต้องไม่อยู่ใน source code

## 10) Observability & Traceability
### 10.1 Correlation ID Strategy
- สร้าง `correlation_id` ตั้งแต่ API รับคำขอ
- ใช้ค่าเดียวกันต่อเนื่องไปยัง queue message, worker logs, DB audit

### 10.2 Telemetry
- Logs: request logs, auth logs, job state transitions, worker execution logs, error logs
- Metrics: queue depth, task duration, job success/failure rate, per-model latency
- Traces: login → request → publish → consume → persist result

### 10.3 Trace Explorer
- ค้นหาโดย `correlation_id`, `job_id`, `batch_id`, `image_id`
- ใช้เพื่อ investigate slow jobs, partial failures, duplicate processing

## 11) Performance & Reliability
### 11.1 Targets (baseline)
- Submit API ตอบกลับทันทีหลังสร้าง job
- Status API p95 ต่ำกว่า 300 ms
- งานภาพเดี่ยวไม่ควรถูก block โดย batch ใหญ่

### 11.2 Backpressure & Isolation
- ใช้ queue เพื่อ absorb spike
- แยก worker pool ตามประเภท model ได้
- จำกัด concurrency ต่อ worker หรือ per-model

### 11.3 Idempotency
- ใช้ `task_id` เป็น idempotency anchor
- ก่อนเขียน result ใหม่ ต้องเช็กว่ามีผลลัพธ์ task นี้แล้วหรือยัง

### 11.4 Retry / DLQ
- transient error retry ตาม policy
- permanent error เข้า DLQ พร้อม reason
- admin สามารถ reprocess แบบควบคุมได้

## 12) Deployment Reference
- Frontend และ API สามารถ deploy เป็น web services แยกกัน
- Workers deploy เป็น scalable worker replicas
- PostgreSQL ใช้ managed DB หรือ stateful deployment
- Object Storage ใช้ cloud storage หรือ on-prem compatible storage
- Queue ใช้ RabbitMQ หรือ broker ที่รองรับ pattern เดียวกัน
- Environment matrix:
  - `local-dev`: `AUTH_MODE=dev`
  - `test/staging/production`: `AUTH_MODE=entra`

## 13) Operational Runbooks ขั้นต่ำ
- Runbook สำหรับ auth failure หรือ token validation failure
- Runbook สำหรับ job stuck
- Runbook สำหรับ queue backlog สูงผิดปกติ
- Runbook สำหรับ model load failure
- Runbook สำหรับ DLQ inspection และ retry
- Runbook สำหรับ storage access failure

## Appendix A) Minimal Event Payload Example
```json
{
  "event": "prediction.task.created",
  "payload": {
    "job_id": "job_01",
    "batch_id": "batch_01",
    "image_id": "img_01",
    "model_key": "histopath-v1",
    "model_version": "1.0.0",
    "file_uri": "storage://uploads/batch_01/img_01.png"
  },
  "meta": {
    "schema_version": "v1",
    "occurred_at": "2026-05-04T10:00:00Z"
  }
}
```

## Appendix B) Evidence Mapping
- Requirement `FR-AUTH-*` ตรวจด้วย auth integration tests
- Requirement `FR-API-*` ตรวจด้วย API integration tests
- Requirement `FR-INF-*` ตรวจด้วย worker integration tests และ result persistence tests
- Requirement `FR-UI-*` ตรวจด้วย E2E tests
- Requirement ด้าน reliability ตรวจด้วย retry/DLQ scenario tests
