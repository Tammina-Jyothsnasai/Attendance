# Calibo Pulse — Database Schema Documentation

Database engine: **MySQL 8.x** (`utf8mb4_unicode_ci`, InnoDB)  
DDL script: [`database/schema.sql`](../database/schema.sql)

## Table Catalog (13 Tables)

| # | Table | Primary Key | Purpose |
|---|---|---|---|
| 1 | `users` | `user_id` (`ADM001`, `TRN001`, `LRN001`…) | Centralized authentication credentials, role (`ADMIN`, `TRAINER`, `LEARNER`), email, mobile, BCrypt hash, account status |
| 2 | `trainers` | `trainer_id` | Trainer-specific profile linked 1:1 to `users` |
| 3 | `batches` | `batch_id` (`BAT001`…) | Training batches, course names, start/end dates, primary trainer, status |
| 4 | `learners` | `learner_id` | Learner profile linked 1:1 to `users`, current active batch FK, joining date |
| 5 | `learner_batches` | `id` (BIGINT AUTO_INCREMENT) | Historical + active learner-to-batch assignments (`is_active` enforces single active batch per learner) |
| 6 | `trainer_batches` | `id` (BIGINT AUTO_INCREMENT) | Many-to-many trainer-to-batch assignment table (`UNIQUE(trainer_id, batch_id)`) |
| 7 | `leave_applications` | `leave_application_id` (`LEV001`…) | Full/Half day leave applications, dates, reason, optional document metadata, review outcome |
| 8 | `leave_approvals` | `approval_id` (BIGINT AUTO_INCREMENT) | Immutable decision history for leave approvals, rejections, and cancellations |
| 9 | `attendance` | `attendance_id` (`ATT0001`…) | Daily attendance records (`UNIQUE(learner_id, batch_id, attendance_date)`) |
| 10 | `attendance_audit_logs` | `audit_id` (BIGINT AUTO_INCREMENT) | Complete audit trail of every attendance correction (previous/new status, reason, actor, timestamp) |
| 11 | `holidays` | `holiday_id` (`HOL001`…) | Academy holidays and non-working days excluded from countable denominator |
| 12 | `notifications` | `notification_id` (`NOT001`…) | In-app notifications with read/unread state, timestamps, and optional `dedup_key` to prevent duplicate reminders |
| 13 | `system_settings` | `setting_key` | Admin-configurable policies (`leave_approval_authority`, `past_date_leave_policy`, `past_date_leave_max_days`, `correction_window_days`, `min_attendance_threshold`) |

## Key Integrity Constraints

- **No duplicate emails:** `uk_users_email` on `users(email)`.
- **No duplicate attendance:** `uk_attendance_unique` on `attendance(learner_id, batch_id, attendance_date)`.
- **No duplicate trainer-batch pairs:** `uk_tb_pair` on `trainer_batches(trainer_id, batch_id)`.
- **Valid date ranges:** `chk_batches_dates` and `chk_leave_dates`.
- **No duplicate automated reminders:** `uk_notif_dedup` on `notifications(dedup_key)`.
- **Foreign key protection:** Referential integrity across all tables using InnoDB FKs.
