# TICKET-015: Security Config and Dev Mode Guard

## Objective
ป้องกันการเปิด Dev Mode ผิด environment และ harden security config.

## Scope
- env guardrails
- CSP/auth config
- startup validation

## Definition of Done
- production/staging ไม่สามารถรัน `AUTH_MODE=dev`
- invalid security config fail-fast

## Evidence
- negative tests
- startup validation logs
