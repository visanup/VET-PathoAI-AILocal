---
ticket_id: TICKET-005
service_name: Inference Worker
type: Backend
status: Open
assigned_to: Cerebra Agent
priority: P0
due_date:
risk_level: High
---

# Service Implementation Ticket: Inference Worker

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-WKR-*`, `FR-RES-*`)
- Verification: `../02-Verification/verification.md` (`TC-WKR-*`, failure injection)
- Architecture: `../03-Architecture/architecture.md` (`Inference Worker Pool`)
- Contract: `../04-Contract/contract.md` (`6) Event Contracts`, `7.3 Result Record Shape`)
- Specs: `../05-Specs/specs.md` (`8) Queue and Worker Specification`)
- Operation: `../06-Operation/operation.md` (`6) Async Processing Operations`)

## 0.1) Dependencies and Ordering
- Depends on: `TICKET-003`, `TICKET-004`, `TICKET-006`
- Blocked by: queue event shape, schema, model artifact availability
- Integration order: consume -> load model -> read image -> infer -> persist result

## 1) In-scope / Out-of-scope
In-scope:
- consume prediction task events
- preprocess image
- load model artifact
- run inference
- normalize output
- persist result and update task/job status

Out-of-scope:
- model training
- auto-scaling controller implementation

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: worker consume task แล้วประมวลผลได้
  - AC1: read image จาก storage ได้
  - AC2: read model metadata ได้
- [ ] US2: worker เขียนผลลัพธ์และอัปเดตสถานะได้
  - AC1: result row shape ตรง contract
  - AC2: terminal state ถูกต้อง
- [ ] US3: worker รองรับ failure handling ได้
  - AC1: transient errors retry ได้
  - AC2: permanent errors เข้า DLQ ตาม policy

## 3) Contract Compliance and Impact
- [ ] consume required event headers ครบ
- [ ] write normalized result fields ครบ
- [ ] respect idempotency by `task_id`

## 4) Data and State Management
- Tables touched:
  - `prediction_tasks`
  - `prediction_results`
  - `prediction_jobs`
- State transitions:
  - `queued -> started -> completed|failed`
  - batch/job aggregate to `completed|failed|partial_failed`
- Idempotency strategy:
  - skip duplicate success writes for same `task_id`

## 5) Observability Checklist
- [ ] Log fields: `correlation_id`, `job_id`, `task_id`, `image_id`, `model_key`
- [ ] Metrics: task duration, success/failure count, retry count
- [ ] Tracing: MQ -> worker -> storage -> DB
- [ ] Heartbeat or worker liveness metric

## 6) Security Checklist
- [ ] no unrestricted file path reads
- [ ] model artifact path validation
- [ ] no raw image logging

## 7) Verification and Evidence Pack
- Tests:
  - happy path task consumption
  - invalid model artifact
  - storage read failure
  - duplicate delivery idempotency
- Mandatory evidence:
  - worker log sample
  - task/result DB rows
  - DLQ sample for permanent failure

## 8) Delivery Notes
- Separate model-specific logic from generic worker orchestration
- Keep result normalization stable for frontend/API consumers
