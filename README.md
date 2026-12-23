# Calibo Pulse — Smart Attendance & Leave Management System

**Organization:** Calibo AI Academy  
**Stack:** React.js + Tailwind CSS + Recharts + Lucide React · Java Spring Boot 3 + Spring Security + JWT + JPA/Hibernate · MySQL 8

> **Demo Data Notice:** This repository ships with the **fictional** development & testing dataset from `Calibo_AI_Academy_Cleaned_Expanded.xlsx` (48 learners, 4 trainers, 2 admins, 4 batches, 432 attendance records, 7 leave applications, 10 notifications, 3 holidays). It is clearly labeled **Demo Data** across the UI and is never presented as live academy attendance.

---

## Project Structure

```
Attendance/
├── backend/                     # Spring Boot 3 REST API (Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/calibo/pulse/
│       │   ├── config/          # SecurityConfig (JWT + CORS), OpenApiConfig
│       │   ├── controller/      # Auth, Common, Admin, Trainer, Learner, Health
│       │   ├── entity/          # 13 JPA entities + enums
│       │   ├── exception/       # ApiException, GlobalExceptionHandler
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── scheduler/       # AttendanceReminderScheduler (@Scheduled)
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, UserDetails
│       │   └── service/         # Calculation, RiskEngine, Attendance, Leave, Report, Notification, Settings, DataSeeder
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── seed/            # Cleaned CSV seed files preserving all workbook IDs
│       └── test/
│           ├── java/com/calibo/pulse/
│           └── resources/application-test.yml
├── frontend/                    # React 18 + Vite + Tailwind CSS
│   ├── package.json
│   ├── vite.config.js           # Proxies /api → http://localhost:8080
│   └── src/
│       ├── api/client.js        # Axios client with JWT Bearer + token refresh
│       ├── components/          # ui/, layout/AppShell, charts/, attendance/
│       ├── context/             # AuthContext, ToastContext
│       └── pages/               # auth/, shared/, admin/, trainer/, learner/
├── database/
│   └── schema.sql               # Standalone MySQL 8 DDL script (13 normalized tables)
└── docs/
    ├── BRD_Understanding.md
    ├── Architecture_and_Diagrams.md  # Use Case, DFD L0/L1, ERD (Mermaid)
    ├── Database_Schema.md
    └── API_and_Testing.md
```

---

## 1. MySQL Database Setup

1. Ensure MySQL Server 8.0+ is running locally on port `3306`.
2. (Optional) Execute [`database/schema.sql`](database/schema.sql) in MySQL Workbench or CLI to create the `calibo_pulse` schema explicitly:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
   *(Spring Boot also auto-creates the database via `createDatabaseIfNotExist=true` and updates tables via Hibernate `ddl-auto: update` on startup.)*
3. Update credentials via environment variables if your MySQL user/password differ from `root`/`root`:
   ```powershell
   $env:DB_USER="root"
   $env:DB_PASSWORD="your_mysql_password"
   ```

---

## 2. Start Backend (Spring Boot)

Requires **Java 17+** and **Maven 3.8+** (`mvn`).

```powershell
cd backend
mvn spring-boot:run
```

On first startup, `DataSeeder` imports the complete fictional demo dataset idempotently (skipping if already imported), hashes all passwords with **BCrypt**, and creates default policy settings.

- Backend API base: `http://localhost:8080/api`
- Swagger / OpenAPI UI: `http://localhost:8080/swagger-ui.html`
- Health endpoint: `http://localhost:8080/api/health`

To run the backend locally **without MySQL** (using persistent H2 file storage in `backend/data/calibo_pulse`):
```powershell
cd backend
java -jar target/calibo-pulse-backend-1.0.0.jar --spring.profiles.active=h2
```

Run automated unit + integration tests (uses H2 MySQL-mode, no live MySQL needed):
```powershell
cd backend
mvn test
```

---

## 3. Start Frontend (React + Vite)

Requires **Node.js 18+**.

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies all `/api` requests straight to `http://localhost:8080`.

Build production bundle:
```powershell
cd frontend
npm run build
```

---

## 4. Development-Only Demo Logins

| Role | Email | Password |
|---|---|---|
| Admin (`ADM001`) | `ananya.rao@calibo.com` | `Admin@Calibo2026` |
| Admin (`ADM002`) | `kiran.kumar@calibo.com` | `Admin@Calibo2026` |
| Trainer (`BAT001`) | `arjun.reddy@calibo.com` | `Trainer@Calibo2026` |
| Learner (`LRN003`, 87.5%) | `rahul.verma@calibo.com` | `Learner@Calibo2026` |
| Learner (`LRN005`, 71.43% Warning) | `david.joseph@calibo.com` | `Learner@Calibo2026` |
| Learner (`LRN011`, 55.56% Critical) | `rohan.das@calibo.com` | `Learner@Calibo2026` |

- **Role-Protected Portals:** Students cannot log in or register on the Trainer or Admin portals (`403 Forbidden` enforced on backend & frontend).
- **Admin Registration (`/register/admin`):** Protected by an Admin Authorization Code (`CALIBO-ADMIN-2026` by default, configurable via `ADMIN_REGISTRATION_CODE`).

See [`docs/API_and_Testing.md`](docs/API_and_Testing.md) for the complete account list and REST endpoint reference, and [`docs/DELIVERABLES_INDEX.md`](docs/DELIVERABLES_INDEX.md) for all 16 project deliverables.
