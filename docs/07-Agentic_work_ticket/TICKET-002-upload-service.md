---
ticket_id: TICKET-002
service_name: Upload Service
type: Backend
status: Open
assigned_to: Cerebra Agent
priority: P0
due_date:
risk_level: High
---

# Service Implementation Ticket: Upload Service

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-UPL-*`)
- Verification: `../02-Verification/verification.md` (`TC-UPL-*`)
- Architecture: `../03-Architecture/architecture.md` (`Upload Service`)
- Contract: `../04-Contract/contract.md` (`3) Upload APIs`)
- Specs: `../05-Specs/specs.md` (`5) Input Validation and Upload Policy`, `10.3 POST /api/v1/uploads`)
- Operation: `../06-Operation/operation.md` (`5.3 Upload Failure Runbook`)

## 0.1) Dependencies and Ordering
- Depends on: `TICKET-001`, `TICKET-004`
- Blocked by: auth middleware, base schema
- Integration order: auth -> upload endpoint -> storage write -> metadata persistence

## 1) In-scope / Out-of-scope
In-scope:
- `POST /api/v1/uploads`
- `GET /api/v1/uploads/{upload_batch_id}`
- file validation, object storage write, upload batch metadata

Out-of-scope:
- client-side chunked upload optimization
- malware scanning pipeline beyond placeholder hooks

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: ผู้ใช้อัปโหลดภาพเดี่ยวหรือหลายภาพได้
  - AC1: รองรับ `multipart/form-data`
  - AC2: คืน `upload_batch_id` และ `image_id`
- [ ] US2: ระบบ reject ไฟล์ที่ไม่ถูก policy
  - AC1: ตรวจ file type
  - AC2: ตรวจ file count และ file size
- [ ] US3: ระบบผูก upload กับ principal ปัจจุบัน
  - AC1: บันทึก `uploaded_by`, `uploaded_by_role`, `auth_mode`

## 3) Contract Compliance and Impact
- [ ] `POST /api/v1/uploads` response ตรง contract
- [ ] ใช้ response envelope กลาง
- [ ] required header `X-Correlation-Id`
- [ ] error codes สอดคล้องกับ upload validation

## 4) Data and State Management
- Tables touched:
  - `upload_batches`
  - `uploaded_images`
- Migration plan:
  - เพิ่ม columns ด้าน identity หากยังไม่มี
- State transitions:
  - create upload batch
  - persist uploaded image metadata
- Idempotency strategy:
  - ใช้ `Idempotency-Key` หากรองรับใน implementation

## 5) Observability Checklist
- [ ] Log fields: `correlation_id`, `upload_batch_id`, `image_id`, `sub`, `auth_mode`
- [ ] Metrics: upload count, invalid upload count, storage write failures
- [ ] Tracing: HTTP -> storage -> DB
- [ ] Health/readiness ครอบคลุม storage dependency

## 6) Security Checklist
- [ ] Protected endpoint
- [ ] Filename sanitization
- [ ] File type and size validation
- [ ] No file content logging

## 7) Verification and Evidence Pack
- Tests:
  - single image upload
  - multi-image upload
  - invalid file type
  - over-limit file count
- Mandatory evidence:
  - sample upload response
  - DB rows for upload batch and images
  - storage object path sample

## 8) Delivery Notes
- Keep storage URI format stable
- Reject entire request on mixed valid/invalid files in MVP
