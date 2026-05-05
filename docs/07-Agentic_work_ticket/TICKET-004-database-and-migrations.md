---
ticket_id: TICKET-004
service_name: Database and Migrations
type: Data
status: Open
assigned_to: Cerebra Agent
priority: P0
due_date:
risk_level: High
---

# Service Implementation Ticket: Database and Migrations

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-DATA-*`, `FR-AUD-*`)
- Verification: `../02-Verification/verification.md` (`contract verification`, `data checks`)
- Architecture: `../03-Architecture/architecture.md` (`Data Architecture`)
- Contract: `../04-Contract/contract.md` (`7) Data Contracts`)
- Specs: `../05-Specs/specs.md` (`11) Database Specification`)
- Operation: `../06-Operation/operation.md` (`9) Database Operations`)

## 0.1) Dependencies and Ordering
- Depends on: none
- Blocked by: none
- Integration order: schema -> migrations -> seed data -> integrity checks

## 1) In-scope / Out-of-scope
In-scope:
- baseline schema for uploads, jobs, tasks, results, models, model_versions
- migration scripts
- seed strategy for active models baseline

Out-of-scope:
- analytics warehouse
- archive strategy beyond minimal retention hooks

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: ระบบเก็บ metadata ตาม contract ได้ครบ
  - AC1: มี columns สำหรับ `submitted_by`, `submitted_by_role`, `auth_mode`
  - AC2: foreign keys สำคัญครบ
- [ ] US2: migration ปลอดภัยต่อการ deploy
  - AC1: rollback plan ชัดเจน
  - AC2: backward compatibility ขั้นต่ำ 1 step
- [ ] US3: model catalog ใช้งานได้
  - AC1: เก็บ active/inactive status ได้
  - AC2: ระบุ version ได้

## 3) Contract Compliance and Impact
- [ ] record shapes ตรง `contract.md`
- [ ] schema รองรับ queue and result persistence
- [ ] changes ที่กระทบ API/event shape ต้องประกาศใน contract ก่อน

## 4) Data and State Management
- Tables touched:
  - `upload_batches`
  - `uploaded_images`
  - `prediction_jobs`
  - `prediction_tasks`
  - `prediction_results`
  - `models`
  - `model_versions`
- Migration plan:
  - create baseline tables and indexes
  - add seed data for active model(s)
- Idempotency strategy:
- unique constraints ตามความเหมาะสม เช่น per-task result uniqueness

## 5) Observability Checklist
- [ ] Metrics: migration success/failure, connection pool saturation, slow query count
- [ ] Logging for migration execution
- [ ] Health/readiness checks for DB connectivity

## 6) Security Checklist
- [ ] least privilege DB user per service role
- [ ] no plaintext secrets in repo
- [ ] audit-relevant fields preserved

## 7) Verification and Evidence Pack
- Tests:
  - migration up/down in test DB
  - FK integrity
  - seed validation
- Mandatory evidence:
  - schema snapshot
  - migration logs
  - sample seeded models rows

## 8) Delivery Notes
- Add indexes for `job_id`, `batch_id`, `image_id`, `status`, `model_key`
- Keep schema naming aligned with `specs.md`
