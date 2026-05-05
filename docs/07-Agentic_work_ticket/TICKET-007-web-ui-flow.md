---
ticket_id: TICKET-007
service_name: Web UI Flow
type: Frontend
status: Open
assigned_to: Cerebra Agent
priority: P1
due_date:
risk_level: Medium
---

# Service Implementation Ticket: Web UI Flow

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-UI-*`)
- Verification: `../02-Verification/verification.md` (`TC-AUTH-*`, `TC-UPL-*`, `TC-PRED-*`)
- Architecture: `../03-Architecture/architecture.md` (`Web App`)
- Contract: `../04-Contract/contract.md` (`GET /api/v1/auth/me`, `GET /api/v1/models`, `Upload APIs`, `Prediction Job APIs`)
- Specs: `../05-Specs/specs.md` (`14) UI Baseline`)
- Operation: `../06-Operation/operation.md` (`16) On-call Cheatsheet`)

## 0.1) Dependencies and Ordering
- Depends on: `TICKET-001`, `TICKET-002`, `TICKET-003`
- Blocked by: stable auth/session, upload, and prediction endpoints
- Integration order: session bootstrap -> upload UI -> model selection -> status -> results

## 1) In-scope / Out-of-scope
In-scope:
- login/session bootstrap
- upload single image and multi-image flow
- model selection UI
- create job flow
- status polling and results display
- admin retry/model management views baseline

Out-of-scope:
- advanced design system
- real-time websockets unless later chosen

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: ผู้ใช้เห็นสถานะ session และ role ของตัวเอง
  - AC1: เรียก `GET /api/v1/auth/me` ได้
  - AC2: แสดง login or dev mode state ได้
- [ ] US2: ผู้ใช้อัปโหลดภาพและเลือก model ได้
  - AC1: รองรับ one or many images
  - AC2: แสดง validation errors ชัดเจน
- [ ] US3: ผู้ใช้ติดตามงานและดูผลลัพธ์ได้
  - AC1: มี loading, empty, error states
  - AC2: รองรับ completed และ partial_failed

## 3) Contract Compliance and Impact
- [ ] frontend request/response mapping ตรง contract
- [ ] ส่ง `X-Correlation-Id` หากมี client responsibility
- [ ] ไม่เดา field ที่ไม่มีใน contract

## 4) Data and State Management
- Client state:
  - session principal
  - upload batch state
  - selected model
  - active job status
  - result list
- Idempotency strategy:
  - guard double submit ของ create job

## 5) Observability Checklist
- [ ] client error logging สำหรับ auth/upload/submit/result pages
- [ ] timing metrics for key flows if implemented
- [ ] render clear correlation ID to support debugging if appropriate

## 6) Security Checklist
- [ ] do not expose secret config to browser
- [ ] role-based UI gating is secondary to backend enforcement
- [ ] do not persist sensitive token data unsafely

## 7) Verification and Evidence Pack
- Tests:
  - session bootstrap
  - upload UI happy path
  - create job button flow
  - status polling
  - result rendering
- Mandatory evidence:
  - screenshots of main flows
  - frontend test logs
  - sample responses used during integration

## 8) Delivery Notes
- Preserve established API contracts over UI convenience
- Treat admin views as privileged flows and hide by role
