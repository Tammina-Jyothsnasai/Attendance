# Calibo Pulse — Project Documentation & Final Demonstration Guide (Deliverable 16)

## 1. Pre-Demo Checklist
1. **Backend Running (`http://localhost:8080`):**
   - With MySQL 8: `cd backend && mvn spring-boot:run`
   - Without MySQL (H2 persistent file mode): `cd backend && java -jar target/calibo-pulse-backend-1.0.0.jar --spring.profiles.active=h2`
   - Verify health: `http://localhost:8080/api/health` → `{"status":"UP"}`
2. **Frontend Running (`http://localhost:5173`):**
   - `cd frontend && npm install && npm run dev`
3. **Automated Tests Passing:**
   - `cd backend && .\mvnw.cmd test` (9/9 unit + integration tests pass)

---

## 2. Step-by-Step Live Demonstration Script

### Step 1: Public Landing Page & Strict Role Authentication
1. Open `http://localhost:5173/` and walk through the **How It Works**, **Role Portals**, **Integrity Guarantees**, and **FAQ** sections.
2. Open `http://localhost:5173/login/trainer` and attempt to sign in with a Student account (`rahul.verma@calibo.com` / `Learner@Calibo2026`) → show that the backend rejects it with `403 Forbidden`.
3. Show **Admin Registration** at `http://localhost:5173/register/admin` → requires the **Admin Authorization Code** (`CALIBO-ADMIN-2026`).
4. Show **Trainer** (`/register/trainer`) and **Student** (`/register/student`) registration saving new users directly into the database and opening their dashboards.

### Step 2: Student Portal Walkthrough
- Login at `/login/student` with `rahul.verma@calibo.com` / `Learner@Calibo2026` (`LRN003`).
- Show **87.5%** attendance (`7` attended / `8` countable days, `1` approved leave excluded), **Monthly Calendar**, **Apply Leave**, and **Cancel Pending Leave**.

### Step 3: Trainer Portal Walkthrough
- Login at `/login/trainer` with `arjun.reddy@calibo.com` / `Trainer@Calibo2026` (`TRN001`, `BAT001`).
- Demonstrate **Mark Attendance** (including leave-locked dates and bulk `Mark All Present`), **Approve/Reject Leave**, and **At-Risk Learners** (`< 75%`).

### Step 4: Admin Portal & Reports Walkthrough
- Login at `/login/admin` with `ananya.rao@calibo.com` / `Admin@Calibo2026` (`ADM001`).
- Show academy-wide KPIs, **Batch/Trainer/Learner Management**, **Holidays**, **Audit Logs**, **Policy Settings**, and **Daily/Monthly CSV Report Exports**.

### Step 5: Swagger API Documentation
- Open `http://localhost:8080/swagger-ui.html` to showcase all documented REST endpoints.

---

## 3. Pushing to GitHub (Deliverable 15)
Run inside the `Attendance/` folder:
```powershell
git init
git add .
git commit -m "Calibo Pulse - Attendance & Leave Management System (All 16 Deliverables)"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```
