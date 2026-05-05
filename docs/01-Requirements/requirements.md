> สถานะ: Draft
> วันที่: 2026-05-04
> อ้างอิงสถาปัตยกรรม: `../00-Blueprint/blueprint.md`

## 1) ภาพรวม (Overview)
เอกสารนี้ระบุข้อกำหนดของระบบ VET-PathoAI Inference Web App สำหรับการอัปโหลดภาพเดี่ยวหรือหลายภาพจาก 1 โฟลเดอร์ เลือก AI Model ที่ต้องการใช้ รับผล prediction กลับผ่าน Web App และใช้ Microsoft Entra ID เป็นระบบ login ใน environment จริง โดยรองรับ Dev Mode สำหรับ local development

### 1.1 เป้าหมาย (Goals)
- ผู้ใช้ต้องสามารถ login ผ่าน Microsoft Entra ID ใน environment จริงได้
- ทีมพัฒนาต้องสามารถใช้ Dev Mode ใน local development ได้โดยไม่รบกวน flow ของ production
- ผู้ใช้ต้องสามารถอัปโหลดภาพเดี่ยวหรือหลายภาพจากโฟลเดอร์ผ่านหน้าเว็บได้
- ผู้ใช้ต้องสามารถเลือก model หรือ model version ที่ระบบเปิดใช้งานอยู่ได้
- ระบบต้องสร้าง prediction job และติดตามสถานะได้จนจบงาน
- ระบบต้องแสดงผลลัพธ์ทั้งระดับ job และระดับภาพได้ชัดเจน
- ระบบต้องเก็บประวัติการประมวลผลเพื่อการตรวจสอบย้อนหลังได้

### 1.2 สิ่งที่ไม่อยู่ในขอบเขต (Non-Goals ใน MVP)
- การ train model ผ่านหน้าเว็บ
- การ annotate หรือ label data
- การเลือก model อัตโนมัติจาก rule engine
- ระบบคิดเงินหรือ quota แบบ advanced
- mobile app

## 2) ขอบเขตงาน (Scope) และระยะส่งมอบ
### 2.1 Phase 1 — MVP-Core
- Microsoft Entra ID login flow
- Dev Mode สำหรับ local development
- Web UI สำหรับอัปโหลดภาพเดี่ยว
- Web UI สำหรับเลือก model
- Upload API
- Prediction Job API
- Job Status API
- Result API
- Inference worker สำหรับประมวลผลภาพเดี่ยว

### 2.2 Phase 2 — Batch and Ops-Ready
- รองรับการอัปโหลดหลายภาพจาก 1 โฟลเดอร์
- Batch job orchestration
- Per-image progress และ batch summary
- Retry / DLQ flow
- Admin view สำหรับ failed jobs

### 2.3 Phase 3 — AI Governance and Expansion
- Model catalog management ที่สมบูรณ์ขึ้น
- Export result history
- Monitoring และ alerting เชิงลึก
- Audit report และ operational analytics

## 3) ผู้ใช้ / บทบาท (Personas & Roles)
- `end_user`: login, อัปโหลดภาพ เลือก model ส่ง prediction และดูผลลัพธ์
- `operator`: ตรวจผลรันงานในระดับ batch และตรวจสอบรายการ failed
- `admin`: เปิด/ปิด model, ดู queue health, retry failed tasks, ตรวจ log และ operational status
- `developer_ops`: ดู telemetry, investigate incident, ปรับ worker/infrastructure
- `local_developer`: ใช้ Dev Mode เพื่อพัฒนาและทดสอบ flow โดยไม่พึ่ง IdP จริง

## 4) สมมติฐาน / ข้อจำกัดเชิงสถาปัตยกรรม (Assumptions & Constraints)
- ใน MVP 1 batch ใช้ได้ 1 model เท่านั้น
- ผู้ใช้เลือก model จากรายการที่ระบบประกาศให้เท่านั้น
- ไฟล์ input เป็นภาพ ไม่รองรับเอกสารหลายหน้าใน MVP
- ผล prediction เป็น AI output เพื่อช่วยงาน ไม่ใช่คำวินิจฉัยสุดท้ายของมนุษย์
- ระบบรองรับ asynchronous processing เป็นหลัก ไม่รอผลใน request เดียว
- โครงสร้าง deployment อาจรันใน containerized environment และสามารถแยก worker scale ได้
- staging และ production ใช้ Microsoft Entra ID (Azure AD เดิม) เป็น identity provider หลัก
- Dev Mode อนุญาตเฉพาะ local development เท่านั้น

## 5) Functional Requirements (FR)

### 5.A Web App / Frontend
- FR-UI-AUTH-01: ผู้ใช้ต้อง login ผ่าน Microsoft Entra ID ได้ใน environment จริง
- FR-UI-AUTH-02: Web App ต้องเก็บและส่ง bearer token ไปยัง API requests ที่ต้องใช้สิทธิ์
- FR-UI-AUTH-03: ใน local development ระบบต้องรองรับ Dev Mode หรือ mock login ได้
- FR-UI-01: ผู้ใช้ต้องสามารถเลือกอัปโหลดภาพเดี่ยวได้
- FR-UI-02: ผู้ใช้ต้องสามารถเลือกหลายภาพจาก 1 โฟลเดอร์ได้ หาก browser รองรับ
- FR-UI-03: ระบบต้องแสดงรายการ model ที่พร้อมใช้งานให้ผู้ใช้เลือกก่อน submit
- FR-UI-04: ระบบต้องแสดง validation error เมื่อไม่มีไฟล์หรือไม่มี model ที่ถูกเลือก
- FR-UI-05: ระบบต้องแสดงสถานะ job อย่างน้อย `queued`, `processing`, `completed`, `failed`, `partial_failed`
- FR-UI-06: สำหรับ batch ระบบต้องแสดงจำนวนภาพทั้งหมด จำนวนที่สำเร็จ จำนวนที่ล้มเหลว และจำนวนที่กำลังประมวลผล
- FR-UI-07: ผู้ใช้ต้องสามารถเปิดดูผลของแต่ละภาพใน batch ได้
- FR-UI-08: ระบบต้องแสดง model name และ model version ที่ใช้กับผลลัพธ์ทุกครั้ง

### 5.B Upload and File Management Service
- FR-UP-01: ระบบต้องรับไฟล์ภาพจาก frontend และจัดเก็บลง storage ได้
- FR-UP-02: ระบบต้องสร้าง file reference หรือ storage URI สำหรับอ้างอิงไฟล์ที่อัปโหลด
- FR-UP-03: ระบบต้องเก็บ metadata ของไฟล์อย่างน้อยชื่อเดิม, ขนาดไฟล์, content type, checksum และเวลาที่อัปโหลด
- FR-UP-04: ระบบต้องรองรับการสร้าง upload batch record เมื่ออัปโหลดหลายภาพ
- FR-UP-05: ระบบต้องปฏิเสธไฟล์ที่ไม่ใช่ชนิดภาพที่อนุญาต
- FR-UP-06: ระบบต้อง sanitize ชื่อไฟล์และไม่อนุญาต path traversal

### 5.C Authentication / Identity
- FR-AUTH-01: API ต้อง validate bearer token จาก Microsoft Entra ID ได้
- FR-AUTH-02: API ต้องรองรับ `AUTH_MODE=dev` สำหรับ local development โดยสร้าง dev user context จาก config
- FR-AUTH-03: API ต้องแยกสิทธิ์อย่างน้อย `end_user`, `operator`, `admin`
- FR-AUTH-04: API ต้องไม่อนุญาตให้เปิด Dev Mode ใน staging หรือ production
- FR-AUTH-05: API ต้องบันทึกข้อมูลการยืนยันตัวตนที่พอใช้ trace ย้อนหลังได้ เช่น subject, role, auth mode
- FR-AUTH-06: ต้องมี endpoint หรือกลไกที่ทำให้ frontend ตรวจ current identity/session ได้

### 5.D Prediction API / Gateway
- FR-API-01: ระบบต้องมี API สำหรับดึงรายการ model ที่ใช้งานได้
- FR-API-02: ระบบต้องมี API สำหรับสร้าง prediction job จาก file reference หรือ batch reference
- FR-API-03: API ต้องตรวจสอบว่า model ที่ผู้ใช้เลือกมีอยู่จริงและ active
- FR-API-04: API ต้องสร้าง `job_id` สำหรับ prediction request ทุกครั้ง
- FR-API-05: หากเป็น batch ระบบต้องสร้าง child task ต่อภาพอย่างชัดเจน
- FR-API-06: API ต้องส่งงานเข้าคิวประมวลผลแบบ asynchronous
- FR-API-07: API ต้องมี endpoint สำหรับดูสถานะ job และ batch
- FR-API-08: API ต้องมี endpoint สำหรับดึงผลลัพธ์ prediction

### 5.E Job Queue / Orchestrator
- FR-QUE-01: ระบบต้องรองรับ queue สำหรับงาน prediction
- FR-QUE-02: ระบบต้องเก็บข้อมูล correlation ระหว่าง job, batch และ image task
- FR-QUE-03: ระบบต้องรองรับ retry สำหรับ transient failures
- FR-QUE-04: ระบบต้องย้าย message ที่ retry ไม่สำเร็จไป DLQ
- FR-QUE-05: ระบบต้องไม่ทำให้ภาพหนึ่งภาพถูกบันทึกผลลัพธ์ซ้ำเมื่อเกิดการส่ง message ซ้ำ

### 5.F Inference Worker Service
- FR-INF-01: Worker ต้องโหลด model ตาม `model_key` และ `model_version` ที่ถูกระบุใน job
- FR-INF-02: Worker ต้อง preprocess input ให้ตรงกับข้อกำหนดของ model
- FR-INF-03: Worker ต้องรัน inference ต่อภาพและบันทึกผลลัพธ์ต่อภาพได้
- FR-INF-04: Worker ต้องอัปเดตสถานะ task ระหว่าง lifecycle เช่น `queued`, `started`, `completed`, `failed`
- FR-INF-05: Worker ต้องเก็บ error code หรือ error reason เมื่อประมวลผลไม่สำเร็จ
- FR-INF-06: Worker ต้องรองรับการประมวลผล batch โดยกระจาย task ตามภาพ

### 5.G Model Catalog / Registry
- FR-MOD-01: ระบบต้องเก็บรายการ model ที่อนุญาตให้ผู้ใช้เลือก
- FR-MOD-02: ระบบต้องเก็บอย่างน้อย `model_key`, `display_name`, `version`, `status`, `task_type`
- FR-MOD-03: ระบบต้องสามารถ mark model เป็น `active`, `inactive`, `deprecated`
- FR-MOD-04: เฉพาะ model ที่ active เท่านั้นที่ frontend มองเห็นและเลือกใช้ได้

### 5.H Results Store
- FR-RES-01: ระบบต้องเก็บผลลัพธ์ prediction ระดับภาพ
- FR-RES-02: ระบบต้องเก็บผลลัพธ์สรุประดับ job หรือ batch
- FR-RES-03: ระบบต้องเก็บ confidence score ถ้ามีจาก model output
- FR-RES-04: ระบบต้องเก็บ raw output หรือ normalized output ในรูปแบบที่ตรวจสอบย้อนหลังได้
- FR-RES-05: ระบบต้องคืนผลลัพธ์พร้อม model version ที่ใช้จริง

### 5.I Admin / Operations
- FR-ADM-01: Admin ต้องดูรายการ failed jobs หรือ failed tasks ได้
- FR-ADM-02: Admin ต้องเห็น DLQ items ที่ต้องจัดการได้
- FR-ADM-03: Admin ต้องสั่ง retry งานที่ล้มเหลวได้อย่างควบคุมได้
- FR-ADM-04: Admin ต้องดูสถานะ model activation ได้

## 6) Data Requirements (DB / Object Storage)
### 6.1 PostgreSQL
- ต้องมีตารางสำหรับ `models`, `model_versions`, `upload_batches`, `uploaded_images`, `prediction_jobs`, `prediction_tasks`, `prediction_results`
- ต้องมี key relation ที่ตาม trace ได้จาก job ไปถึง image task และผลลัพธ์
- ต้องมี timestamp อย่างน้อย `created_at`, `updated_at`
- ต้องมี field สำหรับ status lifecycle ของแต่ละ entity
- ควรเก็บ `submitted_by`, `submitted_by_role` และ `auth_mode` กับ prediction jobs

### 6.2 Object Storage
- ต้องมีพื้นที่เก็บ raw uploaded images
- ต้องรองรับ path structure ที่ผูกกับ `batch_id` หรือ `job_id`
- ควรเก็บ generated artifacts หรือ visualization outputs แยกจาก raw files
- ต้องมี retention policy ที่กำหนดชัดเจน

## 7) Event / Queue Requirements
### 7.1 Event Headers
- ทุก message ต้องมี `schema_version`
- ทุก message ต้องมี `correlation_id`
- message สำหรับ prediction ต้องมี `job_id`
- หากเป็น batch ต้องมี `batch_id`
- หากเป็น per-image task ต้องมี `image_id`
- ต้องมี `model_key` และ `model_version`
- ควรมี `initiated_by_sub` และ `initiated_by_role`

### 7.2 Routing Keys ขั้นต่ำ
- `prediction.job.created`
- `prediction.task.created`
- `prediction.task.started`
- `prediction.task.completed`
- `prediction.task.failed`
- `prediction.batch.completed`
- `prediction.batch.partial_failed`

### 7.3 DLQ Strategy
- transient failure ต้อง retry ก่อนตามจำนวนที่กำหนด
- permanent failure หรือ retry ครบต้องถูกส่งเข้า DLQ
- DLQ item ต้องเก็บข้อมูล error reason และ original identifiers

### 7.4 Contract Versioning
- queue payload ต้องมี version
- breaking changes ต้องทำ version ใหม่
- ควรมีช่วง transition ที่อ่านได้ทั้ง version เก่าและใหม่เมื่อจำเป็น

## 8) Security / Compliance Requirements
- ต้องมีการยืนยันตัวตนผ่าน Microsoft Entra ID ใน environment จริง
- Dev Mode ต้องจำกัดเฉพาะ local development และปิดใช้โดย default
- ห้าม deploy configuration ที่เปิด Dev Mode ไปยัง staging หรือ production
- ต้อง map role/claim จาก token ไปยังสิทธิ์ของระบบได้
- รับเฉพาะไฟล์ชนิดที่อนุญาต
- จำกัดขนาดไฟล์และจำนวนไฟล์ต่อ batch
- sanitize filename และ validate content type
- บันทึก audit trail ของการ submit job และการเปลี่ยนสถานะงาน
- ผลลัพธ์ต้องระบุว่าเป็น AI-assisted output
- ห้าม hardcode secrets ใน source code

## 9) Observability / Telemetry Requirements
- ทุก request และ job ต้อง trace ได้ด้วย `correlation_id`
- ต้องมี structured logs สำหรับ frontend-facing API และ worker
- ต้องมี metrics อย่างน้อย queue depth, processing latency, success rate, failure rate
- ต้องมีการเก็บ error logs แยกตาม service และ model
- ต้องเก็บ `sub`, `role`, `auth_mode` ใน log ที่เกี่ยวข้อง โดยไม่ log token ดิบ

## 10) Performance & Scalability Requirements
- Job submission ต้องตอบกลับเร็วโดยไม่รอ inference เสร็จ
- Status API ต้องตอบเร็วพอสำหรับ polling ซ้ำ
- Batch jobs ต้อง scale แบบ per-image task ได้
- Worker ต้อง scale แยกจาก web/API ได้
- ระบบควรรองรับ large batch โดยไม่ block งานภาพเดี่ยว

## 11) Reliability / Operations (Day-2) Requirements
- ระบบต้อง recover จาก worker crash ได้โดยไม่ทำให้สถานะเพี้ยน
- ระบบต้องรองรับ retry และ DLQ flow
- งานต้องมี idempotency protection ในระดับ task processing
- ต้องมีวิธีตรวจสอบว่า task ไหนค้างเกินเวลาและต้องถูก mark หรือ requeue
- ต้องมี startup/runtime guard เพื่อกันการเปิด Dev Mode ใน environment ที่ไม่ใช่ local

## 12) QA / Testing Requirements
- Unit tests สำหรับ validation logic, model eligibility, status aggregation
- Integration tests สำหรับ upload, job creation, queue publish/consume, result persistence
- E2E tests สำหรับ Microsoft Entra ID login flow
- E2E tests สำหรับ single-image flow
- E2E tests สำหรับ folder batch flow
- Negative tests สำหรับ invalid files, invalid model, empty upload, invalid token, worker failure

## 13) Acceptance Criteria Summary (MVP)
- ผู้ใช้สามารถ login ผ่าน Microsoft Entra ID และเข้าหน้าระบบได้
- นักพัฒนาสามารถใช้ Dev Mode ใน local development ได้
- ผู้ใช้สามารถอัปโหลดภาพ 1 ภาพและรับผล prediction ได้สำเร็จ
- ผู้ใช้สามารถอัปโหลดหลายภาพจาก 1 โฟลเดอร์และเห็นผลรายภาพได้
- ผู้ใช้สามารถเลือก model ที่จะใช้รัน prediction ได้ก่อน submit
- ระบบสามารถแสดงสถานะ job ตั้งแต่ queued ถึง completed/failed ได้
- ระบบสามารถเก็บผลลัพธ์พร้อม model version และย้อนตรวจสอบได้

## 14) Out of Scope / Future Enhancements
- การเปรียบเทียบผลลัพธ์จากหลาย model ใน 1 รอบงาน
- human review workflow แบบเต็มรูปแบบ
- feedback loop เพื่อ retrain model
- tenant-specific quotas และ billing

## 15) Open Questions
- จะอนุญาตให้ 1 batch เลือกหลาย model พร้อมกันในอนาคตหรือไม่
- ผลลัพธ์ของแต่ละ model ต้องมี schema กลางเดียวกันหรือยอมให้มี model-specific fields
- ต้องเก็บภาพต้นฉบับไว้นานเท่าใดตามนโยบายข้อมูล
- role ใน Microsoft Entra ID จะ map เข้ากับ `end_user`, `operator`, `admin` ด้วยวิธีใด เช่น app roles หรือ group claims
