# Calibo Pulse — Architecture, Diagrams & Design Specifications

## 1. System Architecture

Calibo Pulse follows a clean three-tier client–server architecture:

```mermaid
flowchart LR
    UI["React 18 + Tailwind CSS\n(Recharts, Lucide, React Router)"]
    API["Spring Boot 3 REST API\n(Spring Security + JWT + JPA)"]
    DB[("MySQL 8 Database\n(12+ Normalized Tables)")]
    JOB["Scheduled Job\n(Attendance Reminders & Risk Alerts)"]
    DOC["OpenAPI / Swagger UI\n(/swagger-ui.html)"]

    UI -- "HTTPS / JSON + Bearer JWT" --> API
    API -- "Spring Data JPA / Hibernate" --> DB
    JOB -- "Reads & Writes Alerts" --> API
    API -. "Documents" .-> DOC
```

**Backend Package Layout (`backend/src/main/java/com/calibo/pulse`):**
- `config/` — SecurityConfig, CorsConfig, OpenApiConfig, SchedulingConfig
- `security/` — JwtService, JwtAuthenticationFilter, CustomUserDetails, CustomUserDetailsService
- `entity/` — JPA entities mapped 1:1 to normalized MySQL tables
- `repository/` — Spring Data JPA repositories with custom JPQL queries
- `dto/` — Request/Response DTOs (never exposing password hashes)
- `service/` — Core business logic (AttendanceCalculationService, RiskEngineService, AttendanceService, LeaveService, NotificationService, ReportService, CsvExportService, AdminService, DashboardService, ExcelSeedService)
- `controller/` — REST controllers grouped by Auth, Admin, Trainer, Learner, Common (Notifications, Reports, Holidays, Profile)
- `scheduler/` — AttendanceReminderScheduler (scheduled trainer reminders & daily risk alert scan)
- `exception/` — GlobalExceptionHandler + custom business exceptions

**Frontend Folder Layout (`frontend/src`):**
- `api/` — Axios client with JWT bearer header, refresh/401 expiry handling, and typed endpoint modules
- `context/` — AuthContext (user session, login/logout, role redirect), ToastContext
- `components/ui/` — Reusable design system (Button, Badge, Card, Modal, ConfirmModal, DataTable, Pagination, EmptyState, Skeleton, Input, Select, StatusPill)
- `components/layout/` — AppShell, Sidebar (role-aware navigation), TopBar (search, notification bell, profile menu, Demo Data badge)
- `components/charts/` — DailyTrendChart, MonthlyTrendChart, BatchComparisonChart, StatusDistributionChart, AttendanceHeatmap
- `pages/auth/` — LoginPage, ForgotPasswordPage
- `pages/admin/` — AdminOverview, AdminAttendance, AdminBatches, AdminLearners, AdminTrainers, AdminLeaves, AdminReports, AdminHolidays, AdminNotifications, AdminSettings
- `pages/trainer/` — TrainerOverview, TrainerBatches, TrainerMarkAttendance, TrainerHistory, TrainerLeaves, TrainerAtRisk, TrainerReports, TrainerNotifications
- `pages/learner/` — LearnerOverview, LearnerAttendance, LearnerCalendar, LearnerApplyLeave, LearnerLeaves, LearnerInsights, LearnerNotifications
- `pages/shared/` — ProfilePage, NotFoundPage

---

## 2. Use Case Diagram

```mermaid
flowchart LR
    Admin["Admin"]
    Trainer["Trainer"]
    Learner["Learner"]

    subgraph System["Calibo Pulse System"]
        UC1(("Login / Logout / Password"))
        UC2(("Manage Batches, Trainers, Learners"))
        UC3(("Assign Trainers & Learners"))
        UC4(("Manage Holidays & Policies"))
        UC5(("Mark Daily Attendance"))
        UC6(("Correct Attendance (Audited)"))
        UC7(("Apply for Leave / Cancel Pending"))
        UC8(("Approve / Reject Leave"))
        UC9(("View Attendance Calendar"))
        UC10(("View Smart Risk & Recovery Insights"))
        UC11(("Generate & Export Reports"))
        UC12(("Receive Notifications & Reminders"))
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC6
    Admin --> UC8
    Admin --> UC11
    Admin --> UC12

    Trainer --> UC1
    Trainer --> UC5
    Trainer --> UC6
    Trainer --> UC8
    Trainer --> UC10
    Trainer --> UC11
    Trainer --> UC12

    Learner --> UC1
    Learner --> UC7
    Learner --> UC9
    Learner --> UC10
    Learner --> UC11
    Learner --> UC12
```

---

## 3. Data Flow Diagram — Level 0 (Context Diagram)

```mermaid
flowchart LR
    Admin["Admin"]
    Trainer["Trainer"]
    Learner["Learner"]
    Pulse["Calibo Pulse\nAttendance & Leave System"]
    DB[("MySQL Database")]

    Admin -- "CRUD Data, Policy Config,\nLeave Decisions, Report Filters" --> Pulse
    Pulse -- "Academy KPIs, Audit Logs,\nCSV Reports, Risk Summaries" --> Admin

    Trainer -- "Daily Attendance, Corrections,\nLeave Reviews" --> Pulse
    Pulse -- "Assigned Batches, At-Risk List,\nReminders, Batch Reports" --> Trainer

    Learner -- "Leave Applications,\nCancel Requests" --> Pulse
    Pulse -- "Attendance Calendar, Recovery Plan,\nLeave Status, Notifications" --> Learner

    Pulse <--> DB
```

---

## 4. Data Flow Diagram — Level 1

```mermaid
flowchart TD
    U["Authenticated User\n(Admin / Trainer / Learner)"] --> P1["1.0 Auth & RBAC\n(JWT + Role Check)"]
    P1 --> D1[("users / trainers / learners")]

    P1 --> P2["2.0 Batch & Assignment\nManagement"]
    P2 --> D2[("batches / learner_batches /\ntrainer_batches / holidays")]

    P1 --> P3["3.0 Attendance\nMarking & Audit"]
    D2 --> P3
    D4[("leave_applications")] --> P3
    P3 --> D3[("attendance &\nattendance_audit_logs")]

    P1 --> P4["4.0 Leave Application\n& Approval Workflow"]
    P4 --> D4
    P4 --> D5[("leave_approvals")]
    P4 -- "Auto-reflect Approved Leave" --> P3
    P4 -- "Trigger Notification" --> P6["6.0 Notification\n& Reminder Engine"]

    D3 --> P5["5.0 Calculation, Risk\n& Recovery Engine"]
    D2 --> P5
    P5 --> P6
    P6 --> D6[("notifications")]

    D3 --> P7["7.0 Reports &\nCSV Export Engine"]
    P5 --> P7
    P7 --> U
```

---

## 5. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o| TRAINERS : "has profile"
    USERS ||--o| LEARNERS : "has profile"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ ATTENDANCE_AUDIT_LOGS : "performs"

    BATCHES ||--o{ TRAINER_BATCHES : "assigned"
    TRAINERS ||--o{ TRAINER_BATCHES : "teaches"

    BATCHES ||--o{ LEARNER_BATCHES : "enrolls"
    LEARNERS ||--o{ LEARNER_BATCHES : "history"

    LEARNERS ||--o{ ATTENDANCE : "recorded for"
    BATCHES ||--o{ ATTENDANCE : "session in"
    TRAINERS ||--o{ ATTENDANCE : "marked by"
    LEAVE_APPLICATIONS ||--o{ ATTENDANCE : "linked leave"

    LEARNERS ||--o{ LEAVE_APPLICATIONS : "submits"
    BATCHES ||--o{ LEAVE_APPLICATIONS : "belongs to"
    LEAVE_APPLICATIONS ||--o{ LEAVE_APPROVALS : "reviewed by"
    USERS ||--o{ LEAVE_APPROVALS : "reviewer"

    ATTENDANCE ||--o{ ATTENDANCE_AUDIT_LOGS : "changes logged"

    USERS {
        varchar id PK
        varchar full_name
        varchar email UK
        varchar mobile_number
        varchar password_hash
        enum role
        enum account_status
        datetime created_at
    }
    TRAINERS {
        varchar trainer_id PK
        varchar user_id FK
        varchar specialization
        enum account_status
    }
    LEARNERS {
        varchar learner_id PK
        varchar user_id FK
        varchar current_batch_id FK
        varchar course_name
        date joining_date
        enum account_status
    }
    BATCHES {
        varchar batch_id PK
        varchar batch_name
        varchar course_name
        date start_date
        date end_date
        varchar primary_trainer_id FK
        enum batch_status
    }
    ATTENDANCE {
        varchar attendance_id PK
        varchar learner_id FK
        varchar batch_id FK
        date attendance_date
        enum status
        varchar marked_by_trainer_id FK
        varchar leave_application_id FK
        varchar remarks
    }
    LEAVE_APPLICATIONS {
        varchar leave_application_id PK
        varchar learner_id FK
        varchar batch_id FK
        enum leave_type
        date from_date
        date to_date
        text reason
        varchar document_url
        enum leave_status
        date submission_date
    }
    HOLIDAYS {
        varchar holiday_id PK
        date holiday_date
        varchar holiday_name
        varchar applicable_to
        varchar description
    }
    NOTIFICATIONS {
        varchar notification_id PK
        varchar recipient_id FK
        enum recipient_role
        varchar notification_type
        text message
        enum read_status
        varchar related_leave_application_id FK
        datetime created_at
    }
```

---

## 6. Key Design Decisions

1. **String Primary Keys (`ADM001`, `TRN001`, `BAT001`, `LRN001`, `ATT0001`, `LEV001`, `NOT001`, `HOL001`)** preserve exact IDs from the provided Excel workbook while supporting sequential auto-generation for newly created records.
2. **Unique Constraint on `attendance (learner_id, batch_id, attendance_date)`** enforces zero duplicate attendance records at both service and database levels.
3. **One Active Batch Per Learner**: Managed via `learner_batches.is_active` and transactional transfer logic so historical batch assignments are preserved intact.
4. **System Settings Table (`system_settings`)**: Persists configurable academy policies (`leave_approval_authority`, `past_date_leave_policy`, `past_date_leave_max_days`, `correction_window_days`, `min_attendance_threshold`).
5. **JWT Security with Refresh Token & Stateless Auth**: Short-lived access token + refresh endpoint + BCrypt password hashing + strict role & resource-ownership checks in both Spring Security and Service layer.
6. **Transparent Risk & Recovery Engine**: Pure deterministic math on real MySQL data — never falsely labeled as ML.
