# VET-PathoAI Inference Web App - contract.md

> เอกสารนี้คือ Contracts ของระบบในระดับ API, Event, และ Data Contract
> สถานะ: Draft
> เวอร์ชัน: v1.1
> วันที่: 2026-05-04
> อ้างอิง: [blueprint.md](/D:/VET-PathoAI-AILocal/docs/00-Blueprint/blueprint.md), [requirements.md](/D:/VET-PathoAI-AILocal/docs/01-Requirements/requirements.md), [architecture.md](/D:/VET-PathoAI-AILocal/docs/03-Architecture/architecture.md)

---

## 0) Conventions

### 0.1 API Versioning
- Public endpoints: `/api/v1/...`
- Admin endpoints: `/api/v1/admin/...`
- Internal endpoints: `/internal/v1/...`

### 0.2 Standard Headers
- Required: `Content-Type`, `X-Correlation-Id`
- Optional: `Authorization`, `Idempotency-Key`, `X-Client-Id`

### 0.3 Response Envelope
Success:
```json
{
  "success": true,
  "data": {},
  "meta": {
    "correlation_id": "<uuid>",
    "timestamp": "<ISO8601>"
  }
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "<ERROR_CODE>",
    "message": "<human-readable-message>",
    "details": {}
  },
  "meta": {
    "correlation_id": "<uuid>",
    "timestamp": "<ISO8601>"
  }
}
```

### 0.4 Error Code Catalog ขั้นต่ำ
- `E_UNAUTHORIZED`
- `E_FORBIDDEN`
- `E_INVALID_INPUT`
- `E_INVALID_FILE_TYPE`
- `E_FILE_TOO_LARGE`
- `E_TOO_MANY_FILES`
- `E_MODEL_NOT_FOUND`
- `E_MODEL_INACTIVE`
- `E_JOB_NOT_FOUND`
- `E_RESULT_NOT_READY`
- `E_ENVIRONMENT_POLICY`
- `E_INTERNAL_ERROR`

## 1) Authentication and Roles

### 1.1 Supported Authentication Modes
- `AUTH_MODE=entra`
  - ใช้ใน `staging` และ `production`
  - client ต้องส่ง `Authorization: Bearer <token>`
  - token ออกโดย `Microsoft Entra ID`
- `AUTH_MODE=dev`
  - ใช้ได้เฉพาะ `local development`
  - backend inject dev identity จาก runtime config
  - ห้ามเปิดใช้ใน `staging` และ `production`

### 1.2 Roles (MVP)
- `end_user`
- `operator`
- `admin`

### 1.3 Minimal Identity Shape
ใน `AUTH_MODE=entra` ระบบคาดหวัง JWT claims ขั้นต่ำประมาณนี้:
```json
{
  "sub": "user_01",
  "oid": "entra-object-id",
  "name": "Dev User",
  "preferred_username": "user@example.com",
  "role": "end_user"
}
```

ใน `AUTH_MODE=dev` ระบบจะสร้าง dev identity ภายในประมาณนี้:
```json
{
  "sub": "dev-user",
  "name": "Local Developer",
  "role": "admin",
  "auth_mode": "dev"
}
```

### 1.4 Endpoint Protection Rules
- `GET /api/v1/health` และ `GET /api/v1/ready` อนุญาตให้เรียกได้โดยไม่ต้อง auth
- endpoint อื่นใน MVP ต้องผ่าน authentication
- admin endpoints ต้อง require role เป็น `operator` หรือ `admin` ตามกรณีใช้งาน

### 1.5 Auth Context Propagation
เมื่อ request ผ่าน auth สำเร็จ ระบบต้องมี context ภายในอย่างน้อย:
- `sub`
- `role`
- `auth_mode`
- `display_name` หรือ `preferred_username` หากมี

## 2) Public API

### 2.1 Health & Readiness
#### GET `/api/v1/health`
Response:
```json
{
  "success": true,
  "data": {
    "status": "ok"
  },
  "meta": {
    "correlation_id": "c1",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

#### GET `/api/v1/ready`
Description:
- ใช้สำหรับ readiness check ของ service และ dependencies ระดับ runtime

### 2.2 Current Auth Context
#### GET `/api/v1/auth/me`
Description:
- คืนข้อมูล identity ปัจจุบันที่ API มองเห็นหลังผ่าน auth middleware แล้ว

Authorization:
- Required

Response:
```json
{
  "success": true,
  "data": {
    "sub": "user_01",
    "name": "Dev User",
    "role": "end_user",
    "auth_mode": "entra"
  },
  "meta": {
    "correlation_id": "c2",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

### 2.3 List Active Models
#### GET `/api/v1/models`
Description:
- คืนรายการ model ที่เปิดใช้งานให้ผู้ใช้เลือก

Authorization:
- Required

Response:
```json
{
  "success": true,
  "data": [
    {
      "model_key": "histopath-v1",
      "display_name": "Histopath Model v1",
      "version": "1.0.0",
      "status": "active",
      "task_type": "classification"
    }
  ],
  "meta": {
    "correlation_id": "c3",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

## 3) Upload APIs

### 3.1 Single or Batch Upload
#### POST `/api/v1/uploads`
Content-Type:
- `multipart/form-data`

Authorization:
- Required

Request fields:
- `files[]`: one or many image files

Response:
```json
{
  "success": true,
  "data": {
    "upload_batch_id": "batch_01",
    "files": [
      {
        "image_id": "img_01",
        "original_name": "sample1.png",
        "storage_uri": "storage://uploads/batch_01/sample1.png"
      }
    ]
  },
  "meta": {
    "correlation_id": "c4",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

Validation rules:
- ต้องมีไฟล์อย่างน้อย 1 ไฟล์
- ไฟล์ทุกไฟล์ต้องเป็นชนิดภาพที่อนุญาต
- ต้องไม่เกินจำนวนไฟล์สูงสุดต่อ batch
- ต้องไม่เกินขนาดรวมสูงสุด

### 3.2 Get Upload Batch
#### GET `/api/v1/uploads/{upload_batch_id}`
Description:
- ดู metadata ของ batch ที่อัปโหลดแล้ว

Authorization:
- Required

## 4) Prediction Job APIs

### 4.1 Create Prediction Job
#### POST `/api/v1/predictions/jobs`
Authorization:
- Required

Request:
```json
{
  "upload_batch_id": "batch_01",
  "model_key": "histopath-v1",
  "model_version": "1.0.0"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "job_id": "job_01",
    "batch_id": "batch_01",
    "status": "queued",
    "submitted_at": "2026-05-04T10:00:00Z"
  },
  "meta": {
    "correlation_id": "c5",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

Rules:
- `upload_batch_id` ต้องมีอยู่จริง
- `model_key` ต้อง active
- หากส่ง `model_version` มา ต้องตรงกับ model ที่เลือก
- 1 request สร้าง 1 job
- ระบบต้องผูก job กับ `sub`, `role`, และ `auth_mode` ของผู้ส่งคำขอ

### 4.2 Get Prediction Job Status
#### GET `/api/v1/predictions/jobs/{job_id}`
Authorization:
- Required

Response:
```json
{
  "success": true,
  "data": {
    "job_id": "job_01",
    "batch_id": "batch_01",
    "model_key": "histopath-v1",
    "model_version": "1.0.0",
    "status": "processing",
    "total_images": 10,
    "completed_images": 6,
    "failed_images": 1,
    "pending_images": 3,
    "submitted_at": "2026-05-04T10:00:00Z",
    "updated_at": "2026-05-04T10:01:00Z"
  },
  "meta": {
    "correlation_id": "c6",
    "timestamp": "2026-05-04T10:01:00Z"
  }
}
```

### 4.3 Get Prediction Results
#### GET `/api/v1/predictions/jobs/{job_id}/results`
Authorization:
- Required

Response:
```json
{
  "success": true,
  "data": {
    "job_id": "job_01",
    "status": "completed",
    "summary": {
      "total_images": 10,
      "completed_images": 10,
      "failed_images": 0
    },
    "results": [
      {
        "image_id": "img_01",
        "task_id": "task_01",
        "prediction_label": "positive",
        "confidence": 0.98,
        "status": "completed",
        "model_key": "histopath-v1",
        "model_version": "1.0.0",
        "raw_output": {}
      }
    ]
  },
  "meta": {
    "correlation_id": "c7",
    "timestamp": "2026-05-04T10:02:00Z"
  }
}
```

## 5) Admin APIs

### 5.1 List Failed Jobs
#### GET `/api/v1/admin/jobs?status=failed`
Authorization:
- Required
- Allowed roles: `operator`, `admin`

### 5.2 Retry Failed Task or Job
#### POST `/api/v1/admin/predictions/jobs/{job_id}/retry`
Authorization:
- Required
- Allowed roles: `operator`, `admin`

Request:
```json
{
  "reason": "manual retry by operator"
}
```

### 5.3 Update Model Activation
#### PATCH `/api/v1/admin/models/{model_key}`
Authorization:
- Required
- Allowed roles: `admin`

Request:
```json
{
  "status": "inactive"
}
```

## 6) Event Contracts

### 6.1 Queue Message Envelope
```json
{
  "event": "prediction.task.created",
  "payload": {},
  "meta": {
    "schema_version": "1.0.0",
    "correlation_id": "c8",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

### 6.2 Required Message Headers
- `schema_version`
- `correlation_id`
- `job_id`
- `batch_id`
- `image_id`
- `task_id`
- `model_key`
- `model_version`
- `retry_count`
- `initiated_by_sub`
- `initiated_by_role`

### 6.3 Example Event: `prediction.task.created`
```json
{
  "event": "prediction.task.created",
  "payload": {
    "task_id": "task_01",
    "job_id": "job_01",
    "batch_id": "batch_01",
    "image_id": "img_01",
    "model_key": "histopath-v1",
    "model_version": "1.0.0",
    "storage_uri": "storage://uploads/batch_01/sample1.png"
  },
  "meta": {
    "schema_version": "1.0.0",
    "correlation_id": "c8",
    "timestamp": "2026-05-04T10:00:00Z"
  }
}
```

### 6.4 Delivery Semantics
- queue ใช้แนวทาง at-least-once delivery
- worker ต้องรองรับ idempotency ระดับ `task_id`

## 7) Data Contracts

### 7.1 Core Entities ขั้นต่ำ
- `models`
- `model_versions`
- `upload_batches`
- `uploaded_images`
- `prediction_jobs`
- `prediction_tasks`
- `prediction_results`

### 7.2 Prediction Job Record Shape
```json
{
  "job_id": "job_01",
  "batch_id": "batch_01",
  "model_key": "histopath-v1",
  "model_version": "1.0.0",
  "status": "queued",
  "submitted_by": "user_01",
  "submitted_by_role": "end_user",
  "auth_mode": "entra",
  "submitted_at": "2026-05-04T10:00:00Z"
}
```

### 7.3 Result Record Shape
```json
{
  "task_id": "task_01",
  "job_id": "job_01",
  "image_id": "img_01",
  "prediction_label": "positive",
  "confidence": 0.98,
  "status": "completed",
  "model_key": "histopath-v1",
  "model_version": "1.0.0",
  "raw_output": {}
}
```

## 8) Compatibility and Change Rules
- การเปลี่ยน response envelope ถือเป็น breaking change
- การเปลี่ยน queue event fields ที่ consumer ใช้งานอยู่ถือเป็น breaking change
- การเปลี่ยน claim mapping ของ role จาก Microsoft Entra ID ถือเป็น contract-impacting change
- การเปลี่ยนความหมายของ role `end_user`, `operator`, `admin` ถือเป็น contract-impacting change
- การเปิด `AUTH_MODE=dev` นอก local environment ถือว่าผิด policy ของระบบ
