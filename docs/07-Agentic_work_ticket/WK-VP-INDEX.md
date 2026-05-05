# WK-VP Master Index (001-072)

สถานะ: ใช้เป็น master source สำหรับ execution tracking.
หมายเหตุ: รายการนี้สะท้อนชุดงานที่ผู้ใช้กำหนด และใช้ mapping กับ TICKET-001..018.

## 001-022 Foundation
- WK-VP-001 to WK-VP-022: Basic development baseline and reconciliation track.

## 023-040 Repository Split + Core Platform
- WK-VP-023 repo split frontend/backend
- WK-VP-024 backend workspace shared packages
- WK-VP-025 frontend vite mui tailwind refactor
- WK-VP-026 database schema upload batch job
- WK-VP-027 frontend folder upload ux
- WK-VP-028 backend upload session api
- WK-VP-029 file job pipeline stabilization
- WK-VP-030 inference worker queue claim
- WK-VP-031 frontend upload jobs results
- WK-VP-032 oocyst worker pipeline
- WK-VP-033 histopath worker pipeline
- WK-VP-034 result persistence artifacts
- WK-VP-035 frontend batch result viewers
- WK-VP-036 contract alignment openapi client
- WK-VP-037 local docker dev environment
- WK-VP-038 auth rbac tenant hardening
- WK-VP-039 observability monitoring
- WK-VP-040 cleanup and backlog

## 041-054 Quality + Infra + Go-Live
- WK-VP-041 e2e regression suite
- WK-VP-042 gcp terraform infrastructure
- WK-VP-043 cicd deployment pipeline
- WK-VP-044 load performance folder batch
- WK-VP-045 environment promotion strategy
- WK-VP-046 domain dns tls cors
- WK-VP-047 db migration rollback seed
- WK-VP-048 backup restore drill
- WK-VP-049 production security gate
- WK-VP-050 vertex ai readiness fallback
- WK-VP-051 cost quota guardrails
- WK-VP-052 incident response runbook
- WK-VP-053 go live post deploy validation
- WK-VP-054 docs reconciliation

## 055-072 Extended Track (with duplicate consolidation)
- WK-VP-055 contract alignment (merge target: WK-VP-036)
- WK-VP-056 local docker dev environment (duplicate of WK-VP-037)
- WK-VP-057 auth rbac tenant hardening (duplicate of WK-VP-038)
- WK-VP-058 gcs raw artifact layout
- WK-VP-059 ai core visionmind integration
- WK-VP-060 vertex ai model registry endpoint
- WK-VP-061 e2e regression suite (duplicate of WK-VP-041)
- WK-VP-062 security pdpa hardening
- WK-VP-063 observability monitoring (duplicate of WK-VP-039)
- WK-VP-064 gcp terraform infrastructure (duplicate of WK-VP-042)
- WK-VP-065 cicd deployment pipeline (duplicate of WK-VP-043)
- WK-VP-066 load performance testing (merge target: WK-VP-044)
- WK-VP-067 go live release readiness (merge target: WK-VP-053)
- WK-VP-068 post deploy validation (merge target: WK-VP-053)
- WK-VP-069 security pdpa hardening (duplicate of WK-VP-062)
- WK-VP-070 model version management
- WK-VP-071 data retention lifecycle
- WK-VP-072 api rate limiting

## Consolidation Rules
- Duplicate tickets mark as `superseded` and keep latest active owner ticket.
- Merge-target tickets keep one canonical ticket with backlink from duplicates.
