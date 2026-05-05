# TICKET-009: Docker Compose and Env Hardening

## Objective
ทำให้ `docker-compose*.yml` และ `.env*` ใช้ตัวแปร path ใหม่และมี schema ตรงกัน.

## Scope
- compose dev/prod/default
- `.env.example`, `.env.docker.*`

## Definition of Done
- `docker compose ... config` ผ่านทุกไฟล์
- ค่า env สำคัญมีครบทุก environment

## Evidence
- compose config validation logs
- env matrix table
