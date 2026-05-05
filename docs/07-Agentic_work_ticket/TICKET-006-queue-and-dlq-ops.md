---
ticket_id: TICKET-006
service_name: Queue and DLQ Operations
type: Infra
status: Open
assigned_to: Cerebra Agent
priority: P1
due_date:
risk_level: Medium
---

# Service Implementation Ticket: Queue and DLQ Operations

## 0) References
- Requirements: `../01-Requirements/requirements.md` (`FR-OPS-*`)
- Verification: `../02-Verification/verification.md` (`TC-OPS-*`, `TC-ADM-*`)
- Architecture: `../03-Architecture/architecture.md` (`Eventing and Queue Architecture`)
- Contract: `../04-Contract/contract.md` (`6) Event Contracts`)
- Specs: `../05-Specs/specs.md` (`9) Queue and Worker Specification`)
- Operation: `../06-Operation/operation.md` (`7) DLQ Operations`, `10) Queue Operations`)

## 0.1) Dependencies and Ordering
- Depends on: `TICKET-004`
- Blocked by: final broker choice and deployment topology
- Integration order: topology -> retry policy -> DLQ visibility -> admin reprocess path

## 1) In-scope / Out-of-scope
In-scope:
- queue topology definition
- retry queue and DLQ configuration
- message retention and reprocess policy
- operational checks for queue health

Out-of-scope:
- full platform automation for auto-scaling
- enterprise multi-region broker replication

## 2) Functional Requirements and Acceptance Criteria
- [ ] US1: prediction tasks ถูกส่งเข้า queue หลักได้
  - AC1: routing key ชัดเจน
  - AC2: consumer read ได้จริง
- [ ] US2: transient failures retry ได้
  - AC1: retry count เพิ่มตาม policy
  - AC2: retry exhausted เข้า DLQ
- [ ] US3: ops มองเห็นและ reprocess DLQ ได้
  - AC1: มี procedure ชัดเจน
  - AC2: มี audit ว่าใครสั่ง retry

## 3) Contract Compliance and Impact
- [ ] headers required by contract are enforced
- [ ] schema version strategy ชัดเจน
- [ ] no undocumented event payload drift

## 4) Data and State Management
- Stateful resources:
  - main queue
  - retry queue
  - dead letter queue
- State transitions:
  - created -> retry -> dead-lettered or completed
- Idempotency strategy:
  - producer and consumer both treat `task_id` as dedupe anchor

## 5) Observability Checklist
- [ ] Metrics: queue depth, publish rate, consume rate, DLQ depth
- [ ] Alerts for queue backlog and DLQ growth
- [ ] Log sample for retry and DLQ transitions

## 6) Security Checklist
- [ ] broker credentials isolated per environment
- [ ] no public exposure of management ports in production by default
- [ ] reprocess path restricted to `operator` and `admin`

## 7) Verification and Evidence Pack
- Tests:
  - publish/consume smoke test
  - retry path
  - DLQ path
  - reprocess authorization
- Mandatory evidence:
  - queue topology screenshot or config export
  - sample message headers
  - DLQ item sample

## 8) Delivery Notes
- Keep manual queue purge out of routine operations
- Align names with `operation.md` runbooks
