# Calibo Pulse — UI Wireframes & Screen Designs (Deliverable 6)

## 1. Design System & Theme
- **Brand Palette:** Calibo Deep Navy (`#0A1628`), Calibo Royal Blue (`#1536A6` / `#2446C8`), Cyan Accent (`#0EA5B7`), Coral Accent (`#EF5A45`), Warm Cream (`#F7F3EE`).
- **Layout Architecture:**
  - **Public Pages:** Top sticky `PublicNavbar` with `Login` dropdown, `Register` dropdown, `How It Works`, `FAQ`, and `Explore Features`.
  - **Authenticated Pages:** `AppShell` with collapsible left sidebar (role-specific navigation), top bar (global search, notifications bell with unread badge, user profile menu & logout), and responsive content canvas.

---

## 2. Public & Authentication Screens

### 2.1 Landing Page (`/`) — `LandingPage.jsx`
- **Hero Section:** Headline, value proposition, `Login` & `Register` primary CTAs, animated Calibo orbit graphic.
- **Workflow Section (`#how-it-works`):** 3-step visual wheel + numbered cards (Daily Attendance Marking, Leave Request & Approval, Live Insights & Reporting).
- **Role Portals (`#portals`):** 3 cards for **Students**, **Trainers**, and **Administrators**, each with direct Login and Register links.
- **Integrity Guarantees & Features (`#features`):** Zero duplicates, leave-locked dates, fair calculation, audited corrections, 75% target tracker.
- **FAQ Accordion (`#faq`) & Footer.**

### 2.2 Role-Protected Login & Registration (`/login/:role`, `/register/:role`) — `AuthPage.jsx`
- **Role Pill Switcher:** Switch between `Admin`, `Trainer`, and `Student`.
- **Login Form:** Email, Password (show/hide toggle), Remember Me, Forgot Password link, and `expectedRole` backend enforcement.
- **Registration Form:**
  - **Student (`/register/student`):** Full Name, Email, Phone, Password, Confirm Password.
  - **Trainer (`/register/trainer`):** Full Name, Email, Phone, Password, Confirm Password.
  - **Admin (`/register/admin`):** Full Name, Email, Phone, Password, Confirm Password, plus **Admin Authorization Code**.

---

## 3. Role-Specific Portal Screens

### 3.1 Student (Learner) Portal (`/learner/*`)
| Screen | Route | Key Components |
|---|---|---|
| **Dashboard Overview** | `/learner` | Attendance % KPI, Attended/Countable/Approved Leave cards, 75% Recovery Planner, Streak counter |
| **Attendance History** | `/learner/attendance` | Filterable date-by-date table with status badges (`Present`, `Late`, `Absent`, `On Leave`, `Pending`) |
| **Monthly Calendar** | `/learner/calendar` | Color-coded calendar grid showing daily statuses and holidays |
| **Apply Leave** | `/learner/apply-leave` | Leave type (`Full Day` / `Half Day`), date range, reason, optional document upload |
| **My Leaves** | `/learner/leaves` | Leave history with `Cancel` action for `Pending` requests and reviewer remarks |
| **Attendance Insights** | `/learner/insights` | Trend charts, risk status badge (`Excellent` / `Good` / `Warning` / `Critical`), CSV report download |

### 3.2 Trainer Portal (`/trainer/*`)
| Screen | Route | Key Components |
|---|---|---|
| **Trainer Overview** | `/trainer` | Assigned batch KPIs, today's marking status, pending leave count, at-risk summary |
| **My Batches** | `/trainer/batches` | Assigned batch cards and learner roster |
| **Mark Attendance** | `/trainer/mark-attendance` | Date selector, `Mark All Present` shortcut, per-learner status & remarks, leave-locked rows |
| **Attendance History & Audit** | `/trainer/history` | Past attendance records with inline correction modal & audit log trail |
| **Student Leaves** | `/trainer/leaves` | Pending/reviewed student leave applications with `Approve` / `Reject` + remarks |
| **My Leaves** | `/trainer/my-leaves` | Trainer's own leave application and status tracker |
| **At-Risk Learners & Reports** | `/trainer/at-risk`, `/trainer/reports` | Learners below 75%, daily/monthly summary tables, CSV export |

### 3.3 Admin Portal (`/admin/*`)
| Screen | Route | Key Components |
|---|---|---|
| **Admin Overview** | `/admin` | Academy-wide KPIs (48+ learners, 4+ trainers, 4+ batches), batch attendance chart, risk distribution |
| **Attendance & Audit Logs** | `/admin/attendance` | Cross-batch attendance sheet, corrections, and full audit log table |
| **Batches** | `/admin/batches` | Create/edit batches, assign primary trainers, view batch learners |
| **Learners** | `/admin/learners` | Create/edit learners, batch transfer modal, batch history |
| **Trainers** | `/admin/trainers` | Create/edit trainers, specialization, status management |
| **Leaves** | `/admin/leaves` | Review student & trainer leave applications across all batches |
| **Reports** | `/admin/reports` | Daily, Monthly, and Learner-level reports with CSV export |
| **Holidays & Settings** | `/admin/holidays`, `/admin/settings` | Manage academy holidays, 75% threshold, leave approval policy, reminder jobs |
