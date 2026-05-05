# VET-PathoAI Inference Web App Architecture Diagram

อ้างอิงร่วมกับ:
- [blueprint.md](/D:/VET-PathoAI-AILocal/docs/00-Blueprint/blueprint.md)
- [requirements.md](/D:/VET-PathoAI-AILocal/docs/01-Requirements/requirements.md)
- [verification.md](/D:/VET-PathoAI-AILocal/docs/02-Verification/verification.md)
- [architecture.md](/D:/VET-PathoAI-AILocal/docs/03-Architecture/architecture.md)
- [contract.md](/D:/VET-PathoAI-AILocal/docs/04-Contract/contract.md)
- [specs.md](/D:/VET-PathoAI-AILocal/docs/05-Specs/specs.md)

```mermaid
flowchart LR
  U["End User"]
  AO["Admin / Operator"]
  DEV["Local Developer"]

  subgraph CLIENT["Client Layer"]
    W["Web App"]
  end

  subgraph ID["Identity Layer"]
    ENTRA["Microsoft Entra ID\n(Azure AD เดิม)"]
    DEVAUTH["Dev Auth Mode\n(local only)"]
  end

  subgraph API["API and Orchestration Layer"]
    UP["Upload Service"]
    PG["Prediction API / Gateway"]
  end

  subgraph ASYNC["Async Processing Layer"]
    MQ["Job Queue"]
    RQ["Retry Queue"]
    DLQ["Dead Letter Queue"]
    WK["Inference Worker Pool"]
  end

  subgraph DATA["Data and Model Layer"]
    OS["Object Storage\nraw images / output artifacts"]
    DB["PostgreSQL\nuploads, jobs, tasks, results"]
    MC["Model Catalog\nactive models and versions"]
  end

  subgraph OBS["Observability Layer"]
    LOG["Structured Logging"]
    MON["Metrics / Monitoring"]
    ALT["Alerts"]
  end

  U --> W
  AO --> W
  DEV -.-> W

  W -->|"login"| ENTRA
  W -->|"upload image(s)"| UP
  W -->|"submit prediction job\nselect model"| PG
  W -.->|"check status / get results"| PG

  PG -->|"token validation / JWKS trust"| ENTRA
  DEV -.->|"AUTH_MODE=dev"| DEVAUTH
  DEVAUTH -.->|"inject dev identity"| PG

  UP -->|"store files"| OS
  UP -->|"write upload metadata"| DB

  PG -->|"read model list"| MC
  PG -->|"create job + tasks"| DB
  PG -->|"publish prediction task(s)"| MQ

  MQ --> WK
  WK -->|"load source image"| OS
  WK -->|"read model metadata"| MC
  WK -->|"write task result + update status"| DB

  WK -->|"transient failure"| RQ
  RQ -->|"retry task"| MQ
  RQ -->|"retry exhausted"| DLQ

  PG -->|"read status + results"| DB

  UP --> LOG
  PG --> LOG
  WK --> LOG
  MQ --> LOG
  RQ --> LOG
  DLQ --> LOG

  LOG --> MON
  MON --> ALT
```

## คำอธิบายสั้น
- ผู้ใช้จริง login ผ่าน `Web App` ไปยัง `Microsoft Entra ID` แล้วใช้ token เพื่อเรียก `Prediction API / Gateway`
- ใน local development นักพัฒนาสามารถใช้ `Dev Auth Mode` ได้ผ่าน `AUTH_MODE=dev` โดย API จะ inject dev identity จาก config ภายในระบบ
- ผู้ใช้ส่งภาพผ่าน `Upload Service` ซึ่งเก็บไฟล์ใน `Object Storage` และบันทึก metadata ลง `PostgreSQL`
- เมื่ออัปโหลดเสร็จ ผู้ใช้เลือก model แล้วสร้าง prediction job ผ่าน `Prediction API / Gateway`
- API อ่านรายการ model จาก `Model Catalog`, สร้าง job/task ใน `PostgreSQL` และส่งงานเข้า `Job Queue`
- `Inference Worker Pool` ดึง task ไปประมวลผล โดยอ่านภาพจาก `Object Storage` และอ่าน model metadata จาก `Model Catalog`
- ผลลัพธ์และสถานะงานถูกบันทึกกลับเข้า `PostgreSQL` และถูกอ่านกลับมาแสดงผลผ่าน API
- หากเกิด transient failure งานจะถูกส่งผ่าน `Retry Queue` และหาก retry ไม่สำเร็จจะเข้าสู่ `Dead Letter Queue`
- ทุกส่วนส่ง telemetry เข้าสู่ `Structured Logging`, `Metrics / Monitoring` และ `Alerts`

## Policy Notes
- `Microsoft Entra ID` เป็นช่องทาง authentication หลักสำหรับ `staging` และ `production`
- `Dev Auth Mode` ใช้ได้เฉพาะ `local development` และต้องถูกปิดใช้งานใน environment อื่นทั้งหมด
- role ขั้นต่ำใน MVP คือ `end_user`, `operator`, และ `admin`
