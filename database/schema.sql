-- =============================================================================
-- Calibo Pulse — MySQL 8 Relational Database Schema
-- Calibo AI Academy — Smart Attendance & Leave Management System
-- =============================================================================

CREATE DATABASE IF NOT EXISTS calibo_pulse
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE calibo_pulse;

-- 1. USERS (Authentication & Common Profile)
CREATE TABLE IF NOT EXISTS users (
  user_id VARCHAR(20) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mobile_number VARCHAR(25),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'TRAINER', 'LEARNER') NOT NULL,
  account_status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_users_email UNIQUE (email),
  INDEX idx_users_role (role),
  INDEX idx_users_status (account_status)
) ENGINE=InnoDB;

-- 2. TRAINERS (Trainer Profiles)
CREATE TABLE IF NOT EXISTS trainers (
  trainer_id VARCHAR(20) PRIMARY KEY,
  user_id VARCHAR(20) NOT NULL,
  specialization VARCHAR(120),
  account_status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_trainers_user UNIQUE (user_id),
  CONSTRAINT fk_trainers_user FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. BATCHES (Academy Batches)
CREATE TABLE IF NOT EXISTS batches (
  batch_id VARCHAR(20) PRIMARY KEY,
  batch_name VARCHAR(120) NOT NULL,
  course_name VARCHAR(120) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  primary_trainer_id VARCHAR(20),
  batch_status ENUM('ACTIVE', 'COMPLETED', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_batches_name UNIQUE (batch_name),
  CONSTRAINT chk_batches_dates CHECK (end_date >= start_date),
  CONSTRAINT fk_batches_primary_trainer FOREIGN KEY (primary_trainer_id) REFERENCES trainers (trainer_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_batches_status (batch_status)
) ENGINE=InnoDB;

-- 4. LEARNERS (Learner Profiles)
CREATE TABLE IF NOT EXISTS learners (
  learner_id VARCHAR(20) PRIMARY KEY,
  user_id VARCHAR(20) NOT NULL,
  current_batch_id VARCHAR(20),
  course_name VARCHAR(120) NOT NULL,
  joining_date DATE NOT NULL,
  account_status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_learners_user UNIQUE (user_id),
  CONSTRAINT fk_learners_user FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_learners_current_batch FOREIGN KEY (current_batch_id) REFERENCES batches (batch_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_learners_batch (current_batch_id),
  INDEX idx_learners_status (account_status)
) ENGINE=InnoDB;

-- 5. LEARNER_BATCHES (Historical & Active Batch Assignments — one active per learner enforced in service + generated/index pattern)
CREATE TABLE IF NOT EXISTS learner_batches (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  learner_id VARCHAR(20) NOT NULL,
  batch_id VARCHAR(20) NOT NULL,
  assigned_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by VARCHAR(20),
  notes VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lb_learner FOREIGN KEY (learner_id) REFERENCES learners (learner_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_lb_batch FOREIGN KEY (batch_id) REFERENCES batches (batch_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_lb_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_lb_learner_active (learner_id, is_active),
  INDEX idx_lb_batch_active (batch_id, is_active)
) ENGINE=InnoDB;

-- 6. TRAINER_BATCHES (Many-to-Many Trainer-to-Batch Assignments)
CREATE TABLE IF NOT EXISTS trainer_batches (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  trainer_id VARCHAR(20) NOT NULL,
  batch_id VARCHAR(20) NOT NULL,
  assigned_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_tb_pair UNIQUE (trainer_id, batch_id),
  CONSTRAINT fk_tb_trainer FOREIGN KEY (trainer_id) REFERENCES trainers (trainer_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tb_batch FOREIGN KEY (batch_id) REFERENCES batches (batch_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_tb_batch (batch_id)
) ENGINE=InnoDB;

-- 7. LEAVE_APPLICATIONS (Learner Leave Requests)
CREATE TABLE IF NOT EXISTS leave_applications (
  leave_application_id VARCHAR(20) PRIMARY KEY,
  learner_id VARCHAR(20) NOT NULL,
  batch_id VARCHAR(20) NOT NULL,
  leave_type ENUM('FULL_DAY', 'HALF_DAY') NOT NULL,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  reason TEXT NOT NULL,
  document_name VARCHAR(255),
  document_path VARCHAR(500),
  leave_status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  reviewed_by_trainer_id VARCHAR(20),
  reviewed_by_user_id VARCHAR(20),
  reviewer_remarks TEXT,
  submission_date DATE NOT NULL,
  reviewed_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_leave_dates CHECK (to_date >= from_date),
  CONSTRAINT fk_leave_learner FOREIGN KEY (learner_id) REFERENCES learners (learner_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_leave_batch FOREIGN KEY (batch_id) REFERENCES batches (batch_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_leave_reviewer_trainer FOREIGN KEY (reviewed_by_trainer_id) REFERENCES trainers (trainer_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_leave_reviewer_user FOREIGN KEY (reviewed_by_user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_leave_learner_status (learner_id, leave_status),
  INDEX idx_leave_batch_status (batch_id, leave_status),
  INDEX idx_leave_dates (from_date, to_date)
) ENGINE=InnoDB;

-- 8. LEAVE_APPROVALS (Approval & Rejection History Audit)
CREATE TABLE IF NOT EXISTS leave_approvals (
  approval_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  leave_application_id VARCHAR(20) NOT NULL,
  reviewer_user_id VARCHAR(20),
  reviewer_role ENUM('ADMIN', 'TRAINER', 'LEARNER') NOT NULL,
  decision ENUM('APPROVED', 'REJECTED', 'CANCELLED') NOT NULL,
  remarks TEXT,
  decided_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_la_application FOREIGN KEY (leave_application_id) REFERENCES leave_applications (leave_application_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_la_reviewer FOREIGN KEY (reviewer_user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_la_application (leave_application_id)
) ENGINE=InnoDB;

-- 9. ATTENDANCE (Daily Attendance Records — Unique per learner, batch, date)
CREATE TABLE IF NOT EXISTS attendance (
  attendance_id VARCHAR(20) PRIMARY KEY,
  learner_id VARCHAR(20) NOT NULL,
  batch_id VARCHAR(20) NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'PENDING') NOT NULL,
  marked_by_trainer_id VARCHAR(20),
  marked_by_user_id VARCHAR(20),
  remarks VARCHAR(500),
  leave_application_id VARCHAR(20),
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_attendance_unique UNIQUE (learner_id, batch_id, attendance_date),
  CONSTRAINT fk_att_learner FOREIGN KEY (learner_id) REFERENCES learners (learner_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_att_batch FOREIGN KEY (batch_id) REFERENCES batches (batch_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_att_trainer FOREIGN KEY (marked_by_trainer_id) REFERENCES trainers (trainer_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_att_user FOREIGN KEY (marked_by_user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_att_leave FOREIGN KEY (leave_application_id) REFERENCES leave_applications (leave_application_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_att_batch_date (batch_id, attendance_date),
  INDEX idx_att_learner_date (learner_id, attendance_date),
  INDEX idx_att_date (attendance_date),
  INDEX idx_att_status (status)
) ENGINE=InnoDB;

-- 10. ATTENDANCE_AUDIT_LOGS (Modification History for Corrections)
CREATE TABLE IF NOT EXISTS attendance_audit_logs (
  audit_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  attendance_id VARCHAR(20) NOT NULL,
  learner_id VARCHAR(20) NOT NULL,
  batch_id VARCHAR(20) NOT NULL,
  attendance_date DATE NOT NULL,
  previous_status ENUM('PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'PENDING'),
  new_status ENUM('PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'PENDING') NOT NULL,
  previous_remarks VARCHAR(500),
  new_remarks VARCHAR(500),
  change_reason VARCHAR(500) NOT NULL,
  modified_by_user_id VARCHAR(20),
  modified_by_role ENUM('ADMIN', 'TRAINER', 'SYSTEM') NOT NULL,
  modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_att FOREIGN KEY (attendance_id) REFERENCES attendance (attendance_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_audit_user FOREIGN KEY (modified_by_user_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_audit_att (attendance_id),
  INDEX idx_audit_batch_date (batch_id, attendance_date)
) ENGINE=InnoDB;

-- 11. HOLIDAYS (Academy Holidays & Non-Working Days)
CREATE TABLE IF NOT EXISTS holidays (
  holiday_id VARCHAR(20) PRIMARY KEY,
  holiday_date DATE NOT NULL,
  holiday_name VARCHAR(150) NOT NULL,
  applicable_to VARCHAR(100) NOT NULL DEFAULT 'All Batches',
  description VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_holiday_date_scope UNIQUE (holiday_date, applicable_to),
  INDEX idx_holidays_date (holiday_date)
) ENGINE=InnoDB;

-- 12. NOTIFICATIONS (In-App Notification Center)
CREATE TABLE IF NOT EXISTS notifications (
  notification_id VARCHAR(20) PRIMARY KEY,
  recipient_id VARCHAR(20) NOT NULL,
  recipient_role ENUM('ADMIN', 'TRAINER', 'LEARNER') NOT NULL,
  notification_type VARCHAR(80) NOT NULL,
  message TEXT NOT NULL,
  read_status ENUM('READ', 'UNREAD') NOT NULL DEFAULT 'UNREAD',
  related_leave_application_id VARCHAR(20),
  related_batch_id VARCHAR(20),
  dedup_key VARCHAR(120),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at DATETIME,
  CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_id) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_notif_leave FOREIGN KEY (related_leave_application_id) REFERENCES leave_applications (leave_application_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_notif_recipient_read (recipient_id, read_status),
  INDEX idx_notif_created (created_at),
  UNIQUE INDEX uk_notif_dedup (dedup_key)
) ENGINE=InnoDB;

-- 13. SYSTEM_SETTINGS (Configurable Academy Policies)
CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  description VARCHAR(255),
  updated_by VARCHAR(20),
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_settings_user FOREIGN KEY (updated_by) REFERENCES users (user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;
