---
ticket_id: TICKET-001
service_name: Auth and Session
type: Full-Stack
status: Open
assigned_to: Cerebra Agent
priority: P0
due_date:
risk_level: High
---

# Service Implementation Ticket: Auth and Session

## 0) References
- Blueprint: `../00-Blueprint/blueprint.md`
- Requirements: `../01-Requirements/requirements.md` (`FR-UI-AUTH-01` to `FR-UI-AUTH-03`, `FR-AUTH-01` to `FR-AUTH-04`)
- Verification: `../02-Verification/verification.md` (`TC-AUTH-*`)
- Architecture: `../03-Architecture/architecture.md`
- Contract: `../04-Contract/contract.md` (`1) Authentication and Roles`, `2.2 GET /api/v1/auth/me`)
- Specs: `../05-Specs/specs.md` (`6) Authentication Specification`, `10.1 GET /api/v1/auth/me`)

## 0.1) Dependencies and Ordering
- Depends on: environment config conventions
- Blocked by: none
- Integration order: config -> auth middleware -> session endpoint -> UI session bootstrap

## 1) In-scope / Out-of-scope
In-scope:
- Implement `AUTH_MODE=entra` and `AUTH_MODE=dev`
- Token validation for Microsoft Entra ID
- Dev identity injection for local development
- `GET /api/v1/auth/me`
- Role extraction and request principal propagation

Out-of-scope:
- Advanced RBAC beyond `end_user`, `operator`, `admin`
- SSO across multiple external systems

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: ผู้ใช้ใน environment จริง login ผ่าน Microsoft Entra ID ได้
  - AC1: API validate token ได้ถูกต้อง
  - AC2: role mapping ทำงานได้อย่างน้อยสำหรับ `end_user`, `operator`, `admin`
- [ ] US2: นักพัฒนาใช้ Dev Mode ใน local ได้
  - AC1: `AUTH_MODE=dev` inject principal ได้จาก config
  - AC2: startup fail หากเปิด Dev Mode นอก local
- [ ] US3: frontend อ่าน session ปัจจุบันได้
  - AC1: `GET /api/v1/auth/me` คืน `sub`, `name`, `role`, `auth_mode`

## 3) Contract Compliance and Impact
- [ ] ไม่เปลี่ยน response envelope กลาง
- [ ] รองรับ `Authorization` header เมื่อ `AUTH_MODE=entra`
- [ ] `GET /api/v1/auth/me` ตรงตาม contract
- [ ] error codes อย่างน้อย `E_UNAUTHORIZED`, `E_FORBIDDEN`, `E_ENVIRONMENT_POLICY`

## 4) Data and State Management
- Tables touched: none required for MVP auth bootstrap
- State read/write:
  - read runtime auth config
  - attach principal ลง request context
- Idempotency strategy:
  - endpoint `GET /api/v1/auth/me` เป็น read-only

## 5) Observability Checklist
- [ ] Log fields: `correlation_id`, `sub`, `role`, `auth_mode`
- [ ] Metrics: auth success count, auth failure count, token validation latency
- [ ] Tracing: HTTP span propagation
- [ ] Health/readiness ครอบคลุม auth config readiness

## 6) Security Checklist
- [ ] Validate issuer, audience, expiry, signature
- [ ] Block `AUTH_MODE=dev` outside local
- [ ] No raw token logging
- [ ] No hardcoded Entra secrets or IDs outside config

## 7) Verification and Evidence Pack
- Tests:
  - unit test claim mapping
  - unit test dev principal injection
  - integration test `GET /api/v1/auth/me`
  - negative test invalid token
- Mandatory evidence:
  - auth success log sample
  - auth failure log sample
  - `GET /api/v1/auth/me` response sample

## 8) Delivery Notes
- Prefer a dedicated `libs/auth` module
- Keep principal shape aligned with `contract.md`
