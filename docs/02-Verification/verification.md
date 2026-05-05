# VET-PathoAI Inference Web App — Verification Plan

> สถานะ: Draft
>
> วันที่: 2026-05-04
>
> อ้างอิง: `../00-Blueprint/blueprint.md`, `../01-Requirements/requirements.md`, `../04-Contract/contract.md`

## 1) เป้าหมายของเอกสารนี้
เอกสารนี้กำหนดวิธีพิสูจน์ว่าระบบ VET-PathoAI Inference Web App ทำงานตรงตาม requirements และ contracts ที่กำหนดไว้ ทั้งในด้าน authentication, functional behavior, API behavior, queue behavior, reliability และ non-functional expectations

## 2) ขอบเขตการทดสอบ (Scope)

### 2.1 Phase 1 — MVP-Core (ต้องผ่านก่อน Go-live)
- ทดสอบ login ผ่าน Microsoft Entra ID
- ทดสอบ Dev Mode ใน local development
- ทดสอบ upload ภาพเดี่ยว
- ทดสอบดึงรายการ model
- ทดสอบสร้าง prediction job
- ทดสอบ polling status
- ทดสอบดึงผลลัพธ์ของงานภาพเดี่ยว
- ทดสอบ validation error พื้นฐาน เช่น invalid file, invalid model และ invalid token

### 2.2 Phase 2 — Batch and Ops-Ready
- ทดสอบ upload หลายภาพจาก 1 โฟลเดอร์
- ทดสอบ batch orchestration และ per-image task creation
- ทดสอบ progress summary ของ batch
- ทดสอบ partial failure
- ทดสอบ retry และ DLQ behavior
- ทดสอบ admin flow สำหรับดู failed jobs และ reprocess

### 2.3 Phase 3 — AI Governance and Expansion
- ทดสอบ model activation/inactivation workflow
- ทดสอบ result export
- ทดสอบ operational analytics และ auditability

## 3) กลยุทธ์การทดสอบ (Test Strategy)

### 3.1 Test Layers
1. Unit: ทดสอบ business logic รายฟังก์ชัน เช่น validation, role mapping, status aggregation, result normalization
2. Contract: ทดสอบว่า HTTP response และ queue payload ตรงตาม contract
3. Integration: ทดสอบการทำงานข้าม service หรือข้าม component
4. E2E: ทดสอบ user journey จริงจากหน้า UI ถึงผลลัพธ์
5. Non-functional: ทดสอบ performance, resilience, observability และ security baseline

### 3.2 Quality Gates ที่ใช้ตัดสินผ่าน / ไม่ผ่าน
- Gate A: unit tests ผ่านทั้งหมดใน modules สำคัญ
- Gate B: API contract tests ผ่านทั้งหมดใน endpoints ที่เป็น MVP
- Gate C: integration tests สำหรับ auth → upload → job → queue → result persistence ผ่าน
- Gate D: E2E tests สำหรับ login และ single-image flow ผ่าน
- Gate E: ไม่มี P1/P2 defect ค้างใน scope ของ Go-live
- Gate F: logs และ metrics ที่จำเป็นต้องถูกปล่อยออกมาครบ

## 4) Environment & Test Setup

### 4.1 Environments
- `local-dev`: ใช้สำหรับ unit และ integration tests เบื้องต้น โดยเปิด `AUTH_MODE=dev`
- `test`: ใช้สำหรับ API/integration automation
- `staging`: ใช้สำหรับ Microsoft Entra ID integration, E2E, failure injection และ non-functional tests

### 4.2 Dependencies ที่ต้องเตรียม
- PostgreSQL instance สำหรับ test
- Object storage หรือ storage emulator
- Message broker เช่น RabbitMQ test instance
- Inference worker runtime พร้อม model test artifacts
- Seed data สำหรับ model catalog
- Microsoft Entra ID app registration หรือ test tenant สำหรับ integration tests

### 4.3 Test Accounts / Roles
- `test_end_user`
- `test_operator`
- `test_admin`
- `test_dev_user`

## 5) Test Data Set

### 5.1 ภาพตัวอย่างทั่วไป (benign set)
- ภาพเดี่ยวขนาดเล็กที่ valid
- ภาพเดี่ยวขนาดปานกลางที่ valid
- batch 5 ภาพ
- batch 20 ภาพ

### 5.2 ชุดข้อมูลสำหรับ negative cases
- ไฟล์นามสกุลไม่ถูกต้อง เช่น `.txt`, `.pdf`
- ไฟล์ภาพที่ content type ไม่ตรง
- batch ว่าง
- model key ที่ไม่มีอยู่จริง
- model ที่ inactive
- access token ที่หมดอายุ
- access token ที่ issuer ไม่ถูกต้อง

### 5.3 Failure Injection Test Set
- ภาพที่ทำให้ worker error แบบควบคุมได้
- mock model artifact ที่โหลดไม่สำเร็จ
- queue message ที่ malformed
- DB connection fail simulation

## 6) Contract Verification

### 6.1 HTTP Contract Checks
- ตรวจว่าทุก endpoint MVP ใช้ response envelope ตาม contract
- ตรวจว่ามี `correlation_id` ใน `meta`
- ตรวจว่ามี HTTP responses ที่สำคัญมี field ตาม schema
- ตรวจว่า error responses ใช้ error code จาก catalog ที่กำหนด
- ตรวจว่า endpoints ที่ต้องใช้สิทธิ์ปฏิเสธ request ที่ไม่มีหรือมี token ไม่ถูกต้อง

### 6.2 MQ Event Contract Checks
- ตรวจว่าทุก event มี `event`, `payload`, `meta`
- ตรวจว่าทุก message มี required headers
- ตรวจว่า `prediction.task.created` มี identifiers ครบ
- ตรวจว่า `prediction.task.completed` และ `prediction.task.failed` มี payload ครบตาม contract
- ตรวจว่า message headers เก็บ `initiated_by_sub` และ `initiated_by_role` เมื่อสร้างจาก user action

## 7) Functional Verification (By Capability)

### 7.AUTH Authentication Verification
- TC-AUTH-01: ผู้ใช้ login ผ่าน Microsoft Entra ID สำเร็จและเรียก protected API ได้
- TC-AUTH-02: token ไม่ถูกต้องต้องถูกปฏิเสธ
- TC-AUTH-03: role `end_user` ต้องเรียก admin endpoint ไม่ได้
- TC-AUTH-04: role `admin` ต้องเรียก admin endpoint ได้
- TC-AUTH-05: ใน local-dev เมื่อ `AUTH_MODE=dev` ระบบต้องสร้าง dev identity ตาม config ได้
- TC-AUTH-06: Dev Mode ต้องไม่เปิดใช้งานใน staging

### 7.A Model Listing Verification
- TC-MOD-01: ดึงรายการ active models ได้สำเร็จ
- TC-MOD-02: model ที่ inactive ต้องไม่แสดงใน public list

### 7.B Upload Verification
- TC-UP-01: อัปโหลดภาพเดี่ยวสำเร็จ
- TC-UP-02: อัปโหลดหลายภาพใน 1 batch สำเร็จ
- TC-UP-03: ระบบปฏิเสธไฟล์ชนิดที่ไม่รองรับ
- TC-UP-04: ระบบปฏิเสธ batch ที่เกินจำนวนไฟล์สูงสุด
- TC-UP-05: metadata ของไฟล์ถูกบันทึกครบ

### 7.C Prediction Job Verification
- TC-JOB-01: สร้าง job จาก upload batch ที่ valid ได้
- TC-JOB-02: ระบบปฏิเสธ invalid model key
- TC-JOB-03: ระบบปฏิเสธ model ที่ inactive
- TC-JOB-04: ระบบคืน `job_id` ได้ทันทีโดยไม่รอผล inference

### 7.D Status Verification
- TC-STS-01: งานใหม่เริ่มต้นที่ `queued`
- TC-STS-02: งานเปลี่ยนเป็น `processing` เมื่อ worker เริ่มทำงาน
- TC-STS-03: งานภาพเดี่ยวเปลี่ยนเป็น `completed` เมื่อสำเร็จ
- TC-STS-04: batch ที่บางภาพล้มเหลวต้องเป็น `partial_failed`
- TC-STS-05: batch ที่ทุกภาพล้มเหลวต้องเป็น `failed`

### 7.E Result Verification
- TC-RES-01: ดึงผลลัพธ์ของงานภาพเดี่ยวได้ครบ
- TC-RES-02: ดึงผลลัพธ์รายภาพของ batch ได้ครบ
- TC-RES-03: ผลลัพธ์ต้องมี `model_key` และ `model_version`
- TC-RES-04: ผลลัพธ์ต้องมี normalized fields และ `raw_output`

### 7.F Retry / DLQ Verification
- TC-OPS-01: transient failure ถูก retry ตาม policy
- TC-OPS-02: task ที่ retry ครบแล้วยัง fail ต้องเข้า DLQ
- TC-OPS-03: admin reprocess DLQ item ได้
- TC-OPS-04: reprocess แล้วไม่เกิด duplicate result

### 7.G Admin Verification
- TC-ADM-01: admin ดูรายการ failed jobs ได้
- TC-ADM-02: admin ดู DLQ items ได้
- TC-ADM-03: admin เปลี่ยน model status ได้

## 8) Non-Functional Verification

### 8.1 Performance
- NFT-PERF-01: submit prediction job ต้องตอบกลับเร็วโดยไม่รอ inference
- NFT-PERF-02: status API ต้องตอบได้ในเกณฑ์ polling ที่รับได้
- NFT-PERF-03: batch ขนาดกลางต้องกระจาย task ไปหลาย worker ได้

### 8.2 Security
- NFT-SEC-01: reject invalid file type
- NFT-SEC-02: reject malformed requests
- NFT-SEC-03: sanitize filename และป้องกัน path traversal
- NFT-SEC-04: admin endpoints ต้องใช้สิทธิ์ที่ถูกต้อง
- NFT-SEC-05: Dev Mode ต้องถูกปิดใน environment ที่ไม่ใช่ local

### 8.3 Reliability / Operations
- NFT-REL-01: worker crash ระหว่างงานต้องไม่ทำให้ DB state เสีย
- NFT-REL-02: duplicate queue delivery ต้องไม่สร้าง duplicate results
- NFT-REL-03: queue backlog ต้องตรวจพบได้ผ่าน metrics

### 8.4 Observability / Traceability
- NFT-OBS-01: trace ได้ด้วย `correlation_id` จาก API ถึง worker
- NFT-OBS-02: job state transition ต้องมี log
- NFT-OBS-03: failed task ต้องมี error log พร้อม identifiers
- NFT-OBS-04: auth logs ต้องมี `sub`, `role`, `auth_mode` โดยไม่ log token ดิบ

## 9) Failure Injection Scenarios
- ปิด worker ระหว่างกำลังประมวลผล task
- ทำให้ model load fail
- ทำให้ DB ช้า หรือ DB unavailable ชั่วคราว
- ส่ง malformed queue message
- ทำให้ object storage read fail
- ทำให้ Entra validation fail ด้วย issuer/audience ที่ผิด

## 10) Evidence & Reporting

### 10.1 Evidence ที่ต้องเก็บ
- test run logs
- API response snapshots สำหรับ contract tests
- queue payload samples
- screenshots หรือ recordings ของ E2E สำคัญ
- metrics screenshot หรือ log extract สำหรับ non-functional checks
- auth flow screenshots หรือ logs
- defect list และ status resolution

### 10.2 รูปแบบรายงาน
- Summary per test suite
- Pass / fail counts
- Failed test details
- Evidence links
- Decision: ready / not ready

## 11) Exit Criteria

### Phase 1 (MVP-Core)
- Microsoft Entra ID login flow ผ่าน
- Dev Mode ทำงานได้ใน local-dev และถูกปิดใน staging
- Single-image upload และ prediction ผ่าน E2E
- Public APIs ตาม MVP ผ่าน contract tests
- ไม่มี blocker defect ค้าง
- Logs และ metrics ขั้นต่ำพร้อมใช้งาน

### Phase 2 (Batch and Ops-Ready)
- Batch flow ผ่าน E2E
- Partial failure, retry, DLQ flow ผ่าน
- Admin operational tests ผ่าน

### Phase 3 (AI Governance and Expansion)
- Model governance flows ผ่าน
- Export/result history ผ่าน
- Operational analytics และ auditability ผ่านตาม requirement
