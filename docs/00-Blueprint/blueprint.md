# VET-PathoAI Inference Web App Blueprint

## 0) เป้าหมาย (Goals)
1. ให้ผู้ใช้งานสามารถอัปโหลดภาพเดี่ยว 1 ภาพ หรืออัปโหลดหลายภาพจาก 1 โฟลเดอร์ผ่าน Web App ได้
2. ให้ผู้ใช้งานเป็นผู้เลือกเองว่าจะใช้ AI Model หรือ Model Version ใดในการทำ Prediction
3. ให้ระบบประมวลผล Prediction ได้อย่างเสถียร และแสดงสถานะกับผลลัพธ์ได้ชัดเจนทั้งกรณีภาพเดี่ยวและแบบหลายภาพ
4. แยกส่วน Web App ออกจากส่วน Inference Worker เพื่อให้ขยายจำนวน Worker ตามปริมาณงานได้ในอนาคต
5. เก็บประวัติการรันงาน ข้อมูล Model และผลลัพธ์ไว้แบบตรวจสอบย้อนหลังได้ และพร้อมต่อยอดภายหลัง
6. รองรับการยืนยันตัวตนผ่าน Microsoft Entra ID (Azure AD เดิม) ใน environment จริง และรองรับ Dev Mode สำหรับ local development อย่างปลอดภัย

## 0.1) สิ่งที่ยังไม่ทำใน MVP (Non-Goals)
- ยังไม่ครอบคลุม workflow สำหรับ training, labeling, retraining หรือ active learning
- ยังไม่มีระบบแนะนำ model อัตโนมัติ หรือเลือก model ให้ตาม business rule
- ยังไม่บังคับใช้ real-time websocket; ใน MVP ใช้ polling ตรวจสถานะได้
- ยังไม่รวมระบบ billing, quota แบบหลาย tenant หรือ customer portal ภายนอก
- ยังไม่ทำ mobile application ในระยะแรก

# 1) ภาพรวมสถาปัตยกรรม (High-Level Architecture)
ระบบนี้เป็น AI inference web application แบบ asynchronous ผู้ใช้จะอัปโหลดภาพ เลือก model ที่ต้องการ กดส่งงาน prediction และเข้าดูผลลัพธ์จากหน้าเว็บได้ โดย Web App จะจัดการ login ผ่าน Microsoft Entra ID ใน staging/production หรือใช้ Dev Mode ใน local development จากนั้น API layer จะรับคำขอ ตรวจสอบความถูกต้องของข้อมูลและสิทธิ์ บันทึก metadata และส่งงานเข้า queue เพื่อให้ worker ไปประมวลผลแยกจาก request หลัก เมื่อ worker ประมวลผลเสร็จ ผลลัพธ์จะถูกบันทึกลง storage/database และเปิดให้ frontend เรียกดูผ่าน status/result API

### เลเยอร์หลักของระบบ
1. Web UI Layer: สำหรับ login, อัปโหลดภาพหรือโฟลเดอร์ เลือก model ดูสถานะงาน และแสดงผล prediction
2. Identity and Access Layer: สำหรับ Microsoft Entra ID login, token validation, role checks และ Dev Mode สำหรับ local
3. API and Orchestration Layer: สำหรับ validate request, validate identity, สร้าง job, บันทึก metadata และประสานงานกับ worker
4. Inference Layer: สำหรับรัน model ตามที่ผู้ใช้เลือก ทั้งแบบภาพเดี่ยวและ batch
5. Data and Storage Layer: สำหรับเก็บไฟล์, job state, model catalog และ prediction results
6. Ops and Observability Layer: สำหรับ logging, metrics, tracing, retry handling และ alert

# 2) โมดูลและความรับผิดชอบ (Modules & Responsibilities)

## A) Web App (Next.js หรือ React SPA)
**หน้าที่:**
- รองรับ login ผ่าน Microsoft Entra ID ใน staging/production
- รองรับ Dev Mode หรือ mock login เฉพาะ local development
- รองรับการอัปโหลดภาพเดี่ยว หรือหลายภาพจากโฟลเดอร์ที่ผู้ใช้เลือก
- ให้ผู้ใช้เลือก model จากรายการ model ที่ระบบอนุญาต
- แสดง validation error ที่ฝั่ง client ก่อนส่งงาน
- แสดงความคืบหน้าระดับ job, ระดับภาพ และผล prediction สุดท้าย
- รองรับการกรองผลลัพธ์ เช่น completed, failed, pending

## B) Upload and File Management Service
**หน้าที่:**
- รับไฟล์ที่อัปโหลดมาจาก frontend
- จัดรูปแบบชื่อไฟล์และ path สำหรับจัดเก็บให้ปลอดภัย
- บันทึกไฟล์ลง object storage หรือ mounted storage
- เก็บ metadata ของไฟล์ เช่น ชื่อเดิม, content type, ขนาดไฟล์, checksum และความสัมพันธ์กับ batch

## C) Prediction API / Gateway
**หน้าที่:**
- เปิด endpoint สำหรับดึงรายการ model, สร้าง job, ดูสถานะงาน และดูผลลัพธ์
- ตรวจ access token จาก Microsoft Entra ID หรือรับ dev identity จาก Dev Mode ตาม environment
- แยกสิทธิ์อย่างน้อยระหว่าง `end_user`, `operator`, `admin`
- ตรวจสอบว่า model ที่เลือกยัง active อยู่และรองรับชนิดไฟล์ที่ส่งเข้ามา
- สร้าง prediction job และ task ย่อยต่อภาพ
- ส่ง job เข้า queue แล้วตอบกลับ job ID ทันทีโดยไม่ต้องรอผล inference

## D) Identity Provider Integration (Microsoft Entra ID + Dev Mode)
**หน้าที่:**
- ใช้ Microsoft Entra ID เป็น identity provider สำหรับ staging/production
- ให้ Web App ทำ OIDC/OAuth2 login flow และส่ง bearer token มากับ API request
- ให้ API validate token และ map role/claim เข้ากับสิทธิ์ของระบบ
- รองรับ `AUTH_MODE=dev` เฉพาะ local development โดย inject หรือ mock user context แบบจำกัดขอบเขต

## E) Job Queue / Orchestrator
**หน้าที่:**
- แยกงาน web request ออกจากงาน inference
- กระจาย task แบบ batch ไปยัง worker หลายตัว
- รองรับ retry และ dead-letter flow เมื่อเกิด failure
- เก็บ correlation data ให้ตรวจสอบ trace ของงานย้อนหลังได้

## F) Inference Worker Service (Python)
**หน้าที่:**
- ดึง job จาก queue และโหลด model version ที่ผู้ใช้เลือก
- ทำ preprocessing, inference และ postprocessing ให้แต่ละภาพ
- บันทึก prediction output, confidence score และ error detail
- อัปเดตสถานะของ task และ batch ระหว่างประมวลผล

## G) Model Catalog / Model Registry Adapter
**หน้าที่:**
- เก็บรายการ model ที่ผู้ใช้เลือกได้พร้อม metadata
- ติดตาม model key, version, task type, input constraints และ deployment status
- ป้องกันไม่ให้เลือกใช้ model ที่เลิกใช้งานแล้ว หรือไม่เข้ากับ input

## H) Results Store
**หน้าที่:**
- บันทึกผลลัพธ์ทั้งระดับ job และระดับภาพ
- รองรับการค้นหาผลลัพธ์ตาม job, batch, model, status และเวลา
- เก็บ result payload แบบมีโครงสร้าง รวมถึง link ไปยัง output artifact

## I) Admin / Operations Console (Optional in MVP, minimal scope)
**หน้าที่:**
- ดู failed jobs, retry status และ queue health
- ตรวจสอบสถานะการเปิดใช้งาน model
- ดู operational logs และ alerts

# 3) โครงสร้าง Monorepo (Monorepo Layout)
```text
<project-root>/
  Backend/
    api/
    workers/
      inference/
    libs/
      shared-types/
      shared-validation/
      shared-config/
      auth/
    db/
    scripts/
  Frontend/
    web/
  manifests/
    models/
    deploy/
  docs/
    00-Blueprint/
```

# 4) Data Flows

ส่วนนี้อธิบายลำดับการทำงานจริงของระบบตั้งแต่ผู้ใช้อัปโหลดภาพไปจนถึงได้ผล prediction กลับมา

## 4.1 Authentication Flow
1. ผู้ใช้เปิด Web App
2. ใน staging/production ระบบ redirect ผู้ใช้ไป login ผ่าน Microsoft Entra ID
3. เมื่อ login สำเร็จ Web App ได้รับ token และใช้ bearer token เรียก API
4. API validate token, อ่าน role/claim และอนุญาตหรือปฏิเสธ endpoint ตามสิทธิ์
5. ใน local development หาก `AUTH_MODE=dev` ระบบใช้ dev identity ที่กำหนดจาก config แทนการ login จริง

## 4.2 Single Image Prediction Flow
1. ผู้ใช้อัปโหลดภาพ 1 ภาพจากหน้าเว็บ
2. Web UI เรียก upload API และได้รับ file reference กลับมา
3. ผู้ใช้เลือก model แล้วกด submit prediction
4. API ตรวจสอบ file reference, model key และ identity จากนั้นสร้าง prediction job
5. API บันทึก job metadata ลง database และ publish message เข้า queue
6. Worker ดึง job ไปประมวลผล โหลด model ที่เลือก และรัน inference
7. Worker บันทึกผลลัพธ์และอัปเดต job status เป็น completed หรือ failed
8. Web UI ใช้ polling เพื่อตรวจสถานะ และแสดงผลลัพธ์สุดท้ายให้ผู้ใช้

## 4.3 Folder / Batch Prediction Flow
1. ผู้ใช้เลือกโฟลเดอร์และอัปโหลดหลายภาพพร้อมกัน
2. Upload service จัดเก็บไฟล์ทั้งหมดและสร้าง batch record 1 ชุด
3. ผู้ใช้เลือก model 1 ตัวสำหรับ batch นี้แล้ว submit prediction
4. API สร้าง batch job และสร้าง child task แยกตามจำนวนภาพ
5. Queue กระจาย task ของแต่ละภาพไปยัง worker ที่ว่าง
6. Worker แต่ละตัวประมวลผลภาพที่ได้รับและบันทึกผลระดับภาพ
7. สถานะของ batch จะถูกคำนวณจากสถานะของ child task ทั้งหมด
8. Web UI แสดงความคืบหน้ารวมของ batch และผลลัพธ์รายภาพ

## 4.4 Result Retrieval Flow
1. Web UI เรียก job status API โดยใช้ `job_id` หรือ `batch_id`
2. API ส่งกลับ current state, จำนวนงาน, timestamp และ result reference
3. เมื่อประมวลผลเสร็จ API จะส่ง prediction summary และรายละเอียดต่อภาพกลับมา
4. ผู้ใช้สามารถเปิดดูผลลัพธ์ของภาพแต่ละภาพจากหน้าผลลัพธ์แบบ batch ได้

## 4.5 Retry / Failure Flow
1. ถ้า inference ของภาพใดล้มเหลว worker จะ mark task นั้นเป็น failed และเก็บ error code
2. Queue retry policy จะ retry เฉพาะ transient failure ตามจำนวนครั้งที่กำหนด
3. ถ้า retry ครบแล้วยังไม่สำเร็จ message จะถูกย้ายไป dead-letter queue
4. Batch status จะกลายเป็น `partial_failed` หรือ `failed` ตามผลรวมของ task ทั้งหมด
5. ฝั่ง admin สามารถสั่ง retry เฉพาะรายการที่ล้มเหลวได้

## 4.6 Model Activation Flow
1. Admin ลงทะเบียน model ใหม่ หรืออัปเดต model manifest
2. Model catalog กำหนดสถานะของ model เป็น active, inactive หรือ deprecated
3. Frontend model list endpoint ส่งกลับเฉพาะ model ที่อนุญาตให้ผู้ใช้เลือกได้

# 5) Event and Queue Contracts
RabbitMQ เป็นตัวเลือกที่เหมาะสมหากระบบยังใช้ AMQP ตามแนวทางเดิม แต่ถึงภายหลังจะเปลี่ยนกลไก queue ก็ยังควรคง contract เชิงแนวคิดชุดนี้ไว้

### Standard Headers
- `request_id`
- `correlation_id`
- `job_id`
- `batch_id`
- `image_id`
- `model_key`
- `model_version`
- `schema_version`
- `created_at`
- `retry_count`
- `initiated_by_sub`
- `initiated_by_role`

### Event Types
- `upload.batch.created`
- `prediction.job.created`
- `prediction.task.created`
- `prediction.task.started`
- `prediction.task.completed`
- `prediction.task.failed`
- `prediction.batch.completed`
- `prediction.batch.partial_failed`

### Example Task Payload
```json
{
  "job_id": "job_01",
  "batch_id": "batch_01",
  "image_id": "img_01",
  "file_uri": "storage://uploads/batch_01/img_01.png",
  "model_key": "histopath-v1",
  "model_version": "1.0.0",
  "submitted_by": "user_01"
}
```

### Contract Versioning
- queue payload ทุกตัวต้องมี `schema_version`
- การเพิ่ม field แบบ backward-compatible ทำได้ใน major version เดิม
- ถ้าเป็น breaking change ต้องเพิ่ม major version ใหม่ และควรมีช่วง migration ที่รองรับหลาย version พร้อมกัน

# 6) PostgreSQL Schema

โครงตารางด้านล่างเป็นแนวทางสำหรับจัดเก็บข้อมูลหลักของระบบ โดยแยกเป็นหมวด model, upload, execution และ audit

## 6.1 Model Catalog
- `models`
- `model_versions`
- `model_deployments`

## 6.2 Upload Tracking
- `upload_batches`
- `uploaded_images`
- `file_artifacts`

## 6.3 Prediction Execution
- `prediction_jobs`
- `prediction_tasks`
- `prediction_results`

## 6.4 Audit and Operations
- `job_events`
- `system_audit_logs`
- `error_logs`

## 6.5 Suggested Key Fields
- `upload_batches`: `batch_id`, `uploaded_by`, `total_images`, `status`, `created_at`
- `uploaded_images`: `image_id`, `batch_id`, `original_name`, `storage_uri`, `checksum`, `size_bytes`
- `models`: `model_key`, `display_name`, `task_type`, `status`
- `model_versions`: `model_version_id`, `model_key`, `version`, `input_constraints`, `artifact_uri`
- `prediction_jobs`: `job_id`, `batch_id`, `model_key`, `model_version`, `status`, `submitted_by`, `submitted_by_role`, `auth_mode`
- `prediction_tasks`: `task_id`, `job_id`, `image_id`, `status`, `started_at`, `finished_at`, `error_code`
- `prediction_results`: `result_id`, `task_id`, `prediction_label`, `confidence`, `raw_output_json`

# 7) Guardrails and Safety

## 7.1 Input Guardrails
- รับเฉพาะไฟล์ภาพที่ระบบรองรับ เช่น `png`, `jpg`, `jpeg` หรือชนิดที่ domain อนุมัติ
- จำกัดขนาดไฟล์สูงสุดและจำนวนภาพสูงสุดต่อ batch
- ตรวจสอบว่า model ที่เลือกมีอยู่จริงและยัง active ก่อนสร้าง job
- ปฏิเสธการ submit โฟลเดอร์ว่าง
- sanitize ชื่อไฟล์ และห้ามเชื่อ path ที่ส่งมาจาก client ตรงๆ

## 7.2 Output Guardrails
- ส่งผลลัพธ์กลับเป็น structured payload ที่ field name คงที่และอ่านโดยระบบอื่นต่อได้
- ต้องมี confidence score และสถานะ error ที่ชัดเจนเมื่อ inference ไม่สำเร็จ
- ระบุให้ชัดว่า output เป็น AI-generated prediction ไม่ใช่ final human diagnosis
- เก็บ model version ไว้ใน result record ทุกครั้งเพื่อให้ตรวจสอบย้อนหลังได้

## 7.3 Operational Safety
- จำกัด worker concurrency ต่อ model เพื่อไม่ให้ใช้ GPU หรือ CPU เกินขีดจำกัด
- ใช้ idempotent task handling เพื่อกันกรณี queue ส่ง message ซ้ำแล้วเกิด result ซ้ำ
- กำหนด retention policy สำหรับ raw files และ output artifacts
- ห้ามเปิด Dev Mode ใน staging หรือ production
- ต้องสามารถตรวจสอบย้อนหลังได้ว่า request ใดมาจาก Entra ID และ request ใดมาจาก Dev Mode

# 8) Quota and Cost Model

## Inbound
- ต้นทุนขาเข้าหลักมาจากจำนวนภาพต่อ batch
- ต้นทุนรองมาจากขนาดไฟล์ ความซับซ้อนของ preprocessing และชนิดของ model ที่เลือก
- ใน MVP สามารถใช้ static limit เช่น จำนวนภาพสูงสุดต่อ batch และขนาดรวมสูงสุดของ upload

## Outbound
- ต้นทุน compute หลักมาจากการ inference ต่อภาพ
- model ที่กินทรัพยากรสูงอาจต้องแยก concurrency pool
- result retrieval API ควรมีต้นทุนต่ำ และทำให้ lightweight ด้วย indexed query

# 9) Performance and Anti-Bottleneck Design
- upload acknowledgment ควรตอบกลับภายใน 2 วินาทีสำหรับการรับ metadata ตามปกติ
- job submission API ต้องตอบ `job_id` กลับทันทีโดยไม่รอ inference เสร็จ
- status API ควรมี p95 latency ต่ำกว่า 300 ms
- batch processing ควรกระจายขนานกันในระดับ image task
- ควร cache การโหลด model ในระดับ worker process เมื่อปลอดภัย เพื่อลด cold start
- batch ใหญ่ต้องไม่ block งานภาพเดี่ยวขนาดเล็ก; ถ้าจำเป็นให้แยก queue priority หรือ worker pool

# 10) Observability and Traceability
- ใช้ structured logs ที่มี `request_id`, `job_id`, `batch_id`, `image_id`, `model_key`, `sub`, `role`, `auth_mode`
- เก็บ metrics สำหรับ queue depth, job throughput, job failure rate, worker latency และ per-model latency
- trace งานตั้งแต่ login / upload request ไปจน prediction task complete ด้วย correlation ID
- แจ้งเตือนเมื่อ retry พุ่งผิดปกติ, DLQ โตขึ้น, model load fail หรือ storage write fail

# 11) Quality Assurance and Regression Testing
- มี unit test สำหรับ request validation, model selection rule และ status aggregation logic
- มี integration test สำหรับ upload API, job creation API, queue publish/consume และ result persistence
- มี E2E test สำหรับ Microsoft Entra ID login flow, single-image flow และ folder batch flow
- มี negative test สำหรับ unsupported file type, invalid model selection, empty batch, invalid token และ worker failure
- มี performance test สำหรับ concurrent batch submission และงานประมวลผลภาพปริมาณมาก

# 12) MVP Roadmap
- Phase 1: login ผ่าน Entra ID, อัปโหลดภาพเดี่ยว, เลือก model, ส่ง prediction, poll status และแสดงผลลัพธ์
- Phase 2: อัปโหลดทั้งโฟลเดอร์, สร้าง batch jobs, แสดง progress รายภาพและ batch summary, รองรับ admin retry flow
- Phase 3: เพิ่ม model catalog management, monitoring ที่ละเอียดขึ้น, exportable result history และ audit analytics

# 13) Open Assumptions
- ใน MVP 1 batch จะใช้ได้เพียง 1 model ที่ผู้ใช้เลือก
- การอัปโหลดแบบโฟลเดอร์จะเกิดจาก browser และแตกเป็นหลาย image files อิสระ
- Authentication ใช้ Microsoft Entra ID สำหรับ staging/production และใช้ Dev Mode เฉพาะ local development
- ระบบมี role ขั้นต่ำคือ `end_user`, `operator`, `admin`
- สถาปัตยกรรมอ้างอิงเบื้องต้นยังใช้ [architecture-diagram.md](/D:/VET-PathoAI-AILocal/docs/architecture-diagram.md) จนกว่าจะทำ system diagram ที่ละเอียดขึ้น
