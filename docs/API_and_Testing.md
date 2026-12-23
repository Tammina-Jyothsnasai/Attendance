# Calibo Pulse — API Reference, Demo Credentials & Testing Guide

## 1. OpenAPI / Swagger UI
When the Spring Boot backend is running on port `8080`:
- **Interactive Swagger UI:** http://localhost:8080/swagger-ui.html
- **OpenAPI JSON Spec:** http://localhost:8080/v3/api-docs
- **Health Check:** http://localhost:8080/api/health

## 2. REST Endpoint Summary

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Authenticate with email/password + optional `expectedRole` (`ADMIN` / `TRAINER` / `LEARNER`), enforces role-portal matching (`403 Forbidden` on mismatch), and returns JWT access token + refresh token + user DTO (no password hash).
- `POST /api/auth/register` — Register a `LEARNER` (Student), `TRAINER`, or `ADMIN` (requires `adminCode` matching `ADMIN_REGISTRATION_CODE`, default `CALIBO-ADMIN-2026`); blocks cross-role re-registration (`403 Forbidden`).
- `POST /api/auth/refresh` — Exchange valid refresh token for new access/refresh tokens.
- `POST /api/auth/logout` — Logout acknowledgment.
- `GET /api/auth/me` — Fetch authenticated user's profile.
- `PUT /api/auth/profile` — Update full name & mobile number.
- `POST /api/auth/change-password` — Verify current password and save BCrypt-hashed new password.
- `POST /api/auth/forgot-password` — Safe reset request endpoint.

### Shared Authenticated Endpoints (`/api`)
- `GET /api/notifications`, `GET /api/notifications/unread-count`
- `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`
- `GET /api/holidays`
- `GET /api/search?q=...` — Role-scoped global search (Admin: all; Trainer: assigned batches only).

### Admin Endpoints (`/api/admin/**` — `ROLE_ADMIN` required)
- `GET /api/admin/dashboard?date=&batchId=`
- `GET/POST /api/admin/batches`, `PUT /api/admin/batches/{id}`, `GET /api/admin/batches/{id}/learners`, `POST /api/admin/batches/{batchId}/assign-trainer`
- `GET/POST /api/admin/trainers`, `PUT /api/admin/trainers/{id}`
- `GET/POST /api/admin/learners`, `PUT /api/admin/learners/{id}`, `POST /api/admin/learners/{id}/transfer`, `GET /api/admin/learners/{id}/batch-history`
- `GET /api/admin/attendance`, `GET /api/admin/attendance/sheet`, `POST /api/admin/attendance/mark`, `PUT /api/admin/attendance/{id}`, `GET /api/admin/attendance/audit-logs`
- `GET /api/admin/leaves`, `PUT /api/admin/leaves/{id}/review`
- `POST /api/admin/holidays`, `DELETE /api/admin/holidays/{id}`
- `GET /api/admin/reports/daily`, `GET /api/admin/reports/daily/export`
- `GET /api/admin/reports/monthly`, `GET /api/admin/reports/monthly/export`
- `GET /api/admin/reports/learner/{learnerId}`, `GET /api/admin/reports/learner/{learnerId}/export`
- `GET/PUT /api/admin/settings`
- `POST /api/admin/jobs/send-reminders`, `POST /api/admin/jobs/run-risk-scan`

### Trainer Endpoints (`/api/trainer/**` — `ROLE_TRAINER` required, assigned batches only)
- `GET /api/trainer/dashboard?date=`
- `GET /api/trainer/batches`, `GET /api/trainer/batches/{batchId}/learners`
- `GET /api/trainer/attendance/sheet`, `POST /api/trainer/attendance/mark`
- `GET /api/trainer/attendance/history`, `PUT /api/trainer/attendance/{id}`, `GET /api/trainer/attendance/audit-logs`
- `GET /api/trainer/leaves`, `PUT /api/trainer/leaves/{id}/review`
- `GET /api/trainer/at-risk`
- `GET /api/trainer/reports/daily`, `GET /api/trainer/reports/monthly`, `GET /api/trainer/reports/monthly/export`

### Learner Endpoints (`/api/learner/**` — `ROLE_LEARNER` required, own records only)
- `GET /api/learner/dashboard`
- `GET /api/learner/attendance`
- `GET /api/learner/calendar?year=&month=`
- `GET /api/learner/insights`
- `GET /api/learner/leaves`, `POST /api/learner/leaves`, `POST /api/learner/leaves/upload`, `PUT /api/learner/leaves/{id}/cancel`
- `GET /api/learner/report/export`

## 3. Development-Only Demo Credentials (Fictional Data)

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | `ananya.rao@calibo.com` | `Admin@Calibo2026` | ADM001 — Full academy access |
| Admin | `kiran.kumar@calibo.com` | `Admin@Calibo2026` | ADM002 — Full academy access |
| Trainer | `arjun.reddy@calibo.com` | `Trainer@Calibo2026` | TRN001 — Assigned `BAT001` |
| Trainer | `meera.sharma@calibo.com` | `Trainer@Calibo2026` | TRN002 — Assigned `BAT002` |
| Trainer | `sai.krishna@calibo.com` | `Trainer@Calibo2026` | TRN003 — Assigned `BAT003` |
| Trainer | `divya.nair@calibo.com` | `Trainer@Calibo2026` | TRN004 — Assigned `BAT004` |
| Learner | `aarav.reddy@calibo.com` | `Learner@Calibo2026` | LRN001 — 100% (Excellent) |
| Learner | `rahul.verma@calibo.com` | `Learner@Calibo2026` | LRN003 — 87.5% (1 approved leave) |
| Learner | `david.joseph@calibo.com` | `Learner@Calibo2026` | LRN005 — 71.43% (2 approved leaves, Warning) |
| Learner | `rohan.das@calibo.com` | `Learner@Calibo2026` | LRN011 — 55.56% (Critical) |

> **Security Note:** All demo credentials are strictly for local development and BCrypt-hashed upon database seed import. Never reuse them in production.

## 4. Automated Test Suite

Backend tests live in `backend/src/test/java/com/calibo/pulse/`:
- `AttendanceAndRiskUnitTest` — Verifies BRD 90% example, recovery class calculation, Critical/Approaching thresholds, and holiday/pending exclusion.
- `CaliboPulseIntegrationTest` — Verifies JWT login (no password hash leakage), strict RBAC across Admin/Trainer/Learner, trainer unassigned batch isolation, learner exact calculation (`LRN003` = 87.5%), and leave apply/cancel workflow.

Run backend tests with:
```bash
cd backend
mvn test
```
