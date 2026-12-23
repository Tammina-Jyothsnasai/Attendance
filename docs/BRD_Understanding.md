# Calibo Pulse — Business Requirement Understanding

**Project:** Calibo Pulse – Smart Attendance & Leave Management System  
**Organization:** Calibo AI Academy  
**Primary Sources:**
1. `Calibo_AI_Academy_Attendance&Leavetracking.docx` (Business Requirement Document)
2. `Calibo_AI_Academy_Cleaned_Expanded.xlsx` (Fictional Development & Testing Dataset)

---

## 1. Executive Summary

Calibo AI Academy delivers multiple technical training programs across concurrent batches (e.g., Generative AI, Python Full Stack, Data Analytics, Java Full Stack). Managing attendance, leave requests, approvals, and reporting manually across batches causes delays, calculation errors, and poor visibility for learners.

**Calibo Pulse** is a centralized, responsive, role-based web application that digitizes daily attendance marking, leave workflows, attendance calculations, rule-based early-warning risk detection, automated notifications, and daily/monthly reporting with CSV/Excel export.

---

## 2. User Roles & Access Scope

| Role | Scope | Key Capabilities |
|---|---|---|
| **Admin** | Academy-wide | Full CRUD on batches, trainers, learners, assignments, holidays; academy-wide attendance viewing/marking/correction; leave approval/rejection (override authority); policy settings (leave approval authority, past-date leave policy, correction window); full reports & exports; notifications. |
| **Trainer** | Assigned batches only | View assigned batches & learner lists; mark daily attendance (Present, Absent, Late; Approved Leave auto-locked as On Leave); bulk mark actions; edit within correction window (audited); review/approve/reject leave requests (per Admin policy); at-risk learner monitoring; batch reports & exports; notifications. |
| **Learner** | Own records only | Personal KPI dashboard; attendance calendar & date-wise history; apply for Full Day / Half Day leave; cancel Pending leave requests; view leave history & reviewer remarks; transparent rule-based Smart Attendance Insights & Recovery Planner; personal report export; notifications. |

**Strict Isolation Rules:**
- Learners can **never** view another learner's attendance, leave, or profile data.
- Trainers can **never** access batches (or learners/attendance/leaves/reports) not assigned to them.
- Passwords are always hashed (BCrypt) and **never** returned in any API response.

---

## 3. Core Attendance Calculation Rule

```
Attendance Percentage = ((Present Days + Late Days) / Countable Working Days) × 100

Countable Working Days = Total Recorded Working Days - Approved Leave Days - Holidays/Non-Working Days - Pending Leave Days
```

- **Present**: Counted as attended (numerator & denominator).
- **Late**: Counted as attended (numerator & denominator).
- **Absent**: Not attended (denominator only).
- **On Leave (Approved)**: Excluded from both numerator and denominator.
- **Pending (awaiting leave decision)**: Excluded until the leave application is decided.
- **Holiday / Non-working day**: Excluded from both numerator and denominator.

### Verification Example (from BRD)
- Total working days = 22
- Present = 16, Late = 2, Absent = 2, Approved Leave = 2
- Countable working days = 22 − 2 = 20
- Attendance % = (16 + 2) / 20 × 100 = **90.00%**

### Verification Example (from Excel Dataset)
- `LRN003` (Rahul Verma, `BAT001`): 9 working days, 1 Approved Leave (`LEV001`), 7 Present, 1 Absent → Countable = 8, Attended = 7 → **87.50%** (`Good`).
- `LRN005` (David Joseph, `BAT001`): 9 working days, 2 Approved Leave (`LEV002`), 5 Present, 2 Absent → Countable = 7, Attended = 5 → **71.43%** (`Warning` / `At Risk`).
- `LRN010` (Keerthi Nair, `BAT002`): 9 working days, 1 Pending (`LEV003`), 6 Present, 2 Absent → Countable = 8, Attended = 6 → **75.00%** (`Good` / `Approaching Risk`).

---

## 4. Attendance Risk & Prediction Engine (Rule-Based)

Calibo Pulse uses a **transparent, deterministic, rule-based analytics engine** (not a trained ML model) grounded in actual MySQL attendance records.

| Category | Threshold | Badge Color | Meaning |
|---|---|---|---|
| **Safe (Excellent)** | ≥ 90% | Green | Consistently strong attendance with ample buffer |
| **Safe (Good)** | 80% – 89.99% | Teal / Green | Meeting academy requirement comfortably |
| **Approaching Risk** | 75% – 79.99% | Yellow | Near the 75% minimum; limited room for absences |
| **At Risk (Warning)** | 60% – 74.99% | Orange | Below 75% minimum; recovery action required |
| **Critical** | < 60% | Red | Significantly below 75%; urgent follow-up needed |

### Formulas
Let $A$ = attended days (Present + Late), $C$ = countable working days, and $T = 0.75$ (minimum required threshold):

1. **Consecutive future classes required to reach 75%** (when $A / C < 0.75$):
   $$\frac{A + x}{C + x} \ge 0.75 \implies x = \left\lceil \frac{0.75 C - A}{0.25} \right\rceil = \lceil 3C - 4A \rceil$$
2. **Additional future absences tolerated before falling below 75%** (when $A / C \ge 0.75$):
   $$\frac{A}{C + y} \ge 0.75 \implies y = \left\lfloor \frac{A - 0.75 C}{0.75} \right\rfloor = \left\lfloor \frac{4A - 3C}{3} \right\rfloor$$

*(Example: If $A = 5, C = 7$ → 71.43%, $x = \lceil 21 - 20 \rceil = 1$ consecutive class needed to reach $6/8 = 75\%$.)*

3. **Recent Trend Analysis**: Compares the attendance rate of the learner's most recent half (or last 4 sessions) against the earlier half to classify trend as `Improving`, `Stable`, or `Declining`.

---

## 5. Business Rules Matrix

1. Unique login email per user.
2. A learner can have only **one active batch** at a time (historical assignments preserved in `learner_batches`).
3. A trainer can be assigned to multiple batches (`trainer_batches`).
4. Unique attendance record per `(learner_id, batch_id, attendance_date)`.
5. Attendance marked only for active learners assigned to the batch on that date.
6. Approved leave automatically populates `On Leave` and blocks accidental overwrite without authorized correction + audit log entry.
7. Pending leave does **not** become `On Leave`; it remains `Pending` (excluded from final calculation until decided).
8. Every attendance correction writes a row to `attendance_audit_logs` with old status, new status, reason, modifier, and timestamp.
9. Overlapping approved leave requests for the same learner are rejected.
10. Learners may cancel only `Pending` leave requests; `Approved` and `Rejected` applications are immutable by learners.
11. Past-date leave policy is configurable by Admin (`ALLOW`, `WITHIN_DAYS`, or `DISALLOW`).
12. Leave approval authority is configurable by Admin (`TRAINER_AND_ADMIN` or `ADMIN_ONLY`).
13. All demo records are clearly flagged as **Demo Data** across the UI.

---

## 6. Reference Dataset Summary (Demo Data)

- **Date Range:** `2026-11-02` to `2026-11-13` (excluding holiday `2026-11-09` Academy Maintenance Day)
- **Admins:** 2 (`ADM001`–`ADM002`)
- **Trainers:** 4 (`TRN001`–`TRN004`)
- **Batches:** 4 (`BAT001`–`BAT004`)
- **Learners:** 48 (`LRN001`–`LRN048`, 12 per batch)
- **Attendance Records:** 432 (`ATT0001`–`ATT0432`, 9 working days × 48 learners)
- **Leave Applications:** 7 (`LEV001`–`LEV007`: 3 Approved, 2 Pending, 1 Rejected, 1 Cancelled)
- **Notifications:** 10 (`NOT001`–`NOT010`)
- **Holidays:** 3 (`HOL001`–`HOL003`)
