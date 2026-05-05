# VET-PathoAI Agentic Work Tickets

## Source of Truth
- Primary execution source: `WK-VP-001..072` (see `WK-VP-INDEX.md`)
- Legacy umbrella tickets: `TICKET-001..018` (see `TICKET_MAPPING.md`)
- If conflict: `docs/04-Contract/contract.md`

## Skill-Governed Workflow (from `.agentskills/skills`)
Applied governance families:
- `57-skill-orchestration/routing-rules`
- `59-architecture-decision/migration-planning`
- `64-meta-standards/config-env-conventions`
- `68-quality-gates-ci-policies/*`
- `69-platform-engineering-lite/env-matrix-dev-stg-prod`

## Quality Gates (Mandatory)
- Gate 1: Requirements/Contract alignment
- Gate 2: Lint/Test/Typecheck pass
- Gate 3: Docker runtime validation (`compose config`, `up --build`)
- Gate 4: Observability + Security checklist
- Gate 5: Evidence pack + docs updated
- Gate 6: Git Commit + Push (mandatory before done)

## Ticket Index
### Legacy Umbrella (Meta)
- [TICKET-001-auth-and-session.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-001-auth-and-session.md)
- [TICKET-002-upload-service.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-002-upload-service.md)
- [TICKET-003-prediction-api.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-003-prediction-api.md)
- [TICKET-004-database-and-migrations.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-004-database-and-migrations.md)
- [TICKET-005-inference-worker.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-005-inference-worker.md)
- [TICKET-006-queue-and-dlq-ops.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-006-queue-and-dlq-ops.md)
- [TICKET-007-web-ui-flow.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-007-web-ui-flow.md)
- [TICKET-008-repo-structure-migration.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-008-repo-structure-migration.md)
- [TICKET-009-docker-compose-and-env-hardening.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-009-docker-compose-and-env-hardening.md)
- [TICKET-010-frontend-runtime-compatibility.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-010-frontend-runtime-compatibility.md)
- [TICKET-011-frontend-routing-and-role-guard.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-011-frontend-routing-and-role-guard.md)
- [TICKET-012-api-contract-regression-suite.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-012-api-contract-regression-suite.md)
- [TICKET-013-worker-queue-idempotency-and-retry.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-013-worker-queue-idempotency-and-retry.md)
- [TICKET-014-observability-and-audit-trace.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-014-observability-and-audit-trace.md)
- [TICKET-015-security-config-and-dev-mode-guard.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-015-security-config-and-dev-mode-guard.md)
- [TICKET-016-e2e-smoke-and-uat-pack.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-016-e2e-smoke-and-uat-pack.md)
- [TICKET-017-release-readiness-and-rollback.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-017-release-readiness-and-rollback.md)
- [TICKET-018-docs-runbook-and-oncall-handoff.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET-018-docs-runbook-and-oncall-handoff.md)

### Master Execution
- [WK-VP-INDEX.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/WK-VP-INDEX.md)
- [TICKET_MAPPING.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/TICKET_MAPPING.md)
- [EXECUTION_WAVES.md](/D:/VET-PathoAI-AILocal/docs/07-Agentic_work_ticket/EXECUTION_WAVES.md)

## Execution Policy
- All implementation planning, prioritization, and closure use WK-VP IDs.
- Legacy tickets are reporting shells only.
- Duplicates must be marked `superseded` in tracker.
