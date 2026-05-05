# TICKET-013: Worker Queue Idempotency and Retry

## Objective
ทำให้ worker + queue มี retry/idempotent behavior ตรงกับ requirement.

## Scope
- retry limit/delay
- DLQ routing
- duplicate message handling

## Definition of Done
- transient error retry ทำงาน
- permanent error ลง DLQ
- duplicate message ไม่สร้างผลซ้ำ

## Evidence
- queue integration tests
- DLQ observation logs
