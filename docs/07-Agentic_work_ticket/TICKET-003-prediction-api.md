---
ticket_id: TICKET-003
service_name: Prediction API
type: Backend
status: Open
assigned_to: Cerebra Agent
priority: P0
due_date:
risk_level: High
---

# Service Implementation Ticket: Prediction API

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-PRED-*`, `FR-MOD-*`, `FR-AUTH-*`)
- Verification: `../02-Verification/verification.md` (`TC-PRED-*`, `TC-AUTH-*`)
- Architecture: `../03-Architecture/architecture.md` (`Prediction API / Gateway`)
- Contract: `../04-Contract/contract.md` (`2.3 GET /api/v1/models`, `4) Prediction Job APIs`, `5) Admin APIs`)
- Specs: `../05-Specs/specs.md` (`7) Model Selection`, `10) API Implementation Specification`)
- Operation: `../06-Operation/operation.md` (`5.4 Prediction Submit Failure Runbook`)

## 0.1) Dependencies and Ordering
- Depends on: `TICKET-001`, `TICKET-002`, `TICKET-004`, `TICKET-006`
- Blocked by: auth, schema, queue topology
- Integration order: models -> create job -> create tasks -> publish queue -> status/results

## 1) In-scope / Out-of-scope
In-scope:
- `GET /api/v1/models`
- `POST /api/v1/predictions/jobs`
- `GET /api/v1/predictions/jobs/{job_id}`
- `GET /api/v1/predictions/jobs/{job_id}/results`
- admin retry and model activation endpoints baseline

Out-of-scope:
- model auto-selection
- long-lived streaming UI channel

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: ผู้ใช้เลือก model และ submit prediction job ได้
  - AC1: validate `upload_batch_id`, `model_key`, `model_version`
  - AC2: create `job_id` และ per-image `task_id`
- [ ] US2: ผู้ใช้ดู job status และผลลัพธ์ได้
  - AC1: summary counts ถูกต้อง
  - AC2: partial results อ่านได้เมื่อ policy อนุญาต
- [ ] US3: operator/admin retry งานที่ล้มเหลวได้
  - AC1: role check ถูกต้อง
  - AC2: retry flow ไม่ทำลาย idempotency

## 3) Contract Compliance and Impact
- [ ] endpoints และ envelopes ตรง `contract.md`
- [ ] persist `submitted_by`, `submitted_by_role`, `auth_mode`
- [ ] queue event headers ครบ
- [ ] admin endpoints ใช้ role policy ตาม contract

## 4) Data and State Management
- Tables touched:
  - `models`
  - `model_versions`
  - `prediction_jobs`
  - `prediction_tasks`
  - `prediction_results`
- State transitions:
  - `uploaded -> queued`
  - `queued -> processing`
  - terminal states via worker
- Idempotency strategy:
  - create job with request-level idempotency key if implemented
  - retry should reference existing failed tasks

## 5) Observability Checklist
- [ ] Log fields: `correlation_id`, `job_id`, `batch_id`, `sub`, `role`, `auth_mode`
- [ ] Metrics: job create success/failure, model lookup failures, queue publish latency
- [ ] Tracing: HTTP -> DB -> MQ
- [ ] Health/readiness ครอบคลุม DB and MQ

## 6) Security Checklist
- [ ] Protected endpoints
- [ ] ownership enforcement for end users
- [ ] role enforcement for admin endpoints
- [ ] no sensitive data leakage in result payload logs

## 7) Verification and Evidence Pack
- Tests:
  - create job happy path
  - inactive model rejection
  - job status aggregation
  - results retrieval
  - admin retry authorization
- Mandatory evidence:
  - sample model list response
  - sample create job response
  - sample status and results response

## 8) Delivery Notes
- Keep `contract.md` as source of truth for payload shape
- Avoid coupling API latency to inference runtime
