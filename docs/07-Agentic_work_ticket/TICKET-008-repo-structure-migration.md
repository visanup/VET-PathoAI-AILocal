# TICKET-008: Repo Structure Migration

## Objective
ย้ายโครงสร้างเป็น `Backend/Frontend/manifests` ให้เสร็จสมบูรณ์ทั้งไฟล์จริงและ path references.

## Scope
- ย้ายโฟลเดอร์จริง
- แก้ import/command paths
- ลบ legacy paths ที่ไม่ใช้

## Definition of Done
- ไม่มี reference ไป `apps/`, `workers/`, `scripts/`, `db/` เดิม
- `npm run check:api`, `check:worker`, `check:web` ผ่าน

## Evidence
- grep report path references
- command output checks
