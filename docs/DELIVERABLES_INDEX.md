# Calibo Pulse — 16 Project Deliverables Index

**Project:** Calibo Pulse — Smart Attendance & Leave Management System  
**Organization:** Calibo AI Academy  

| # | Deliverable | Location / Evidence | Status |
|---|---|---|---|
| 1 | **Business Requirement Understanding** | [`docs/BRD_Understanding.md`](BRD_Understanding.md) | Complete |
| 2 | **Use Case Diagram** | [`docs/Architecture_and_Diagrams.md`](Architecture_and_Diagrams.md#1-use-case-diagram) | Complete |
| 3 | **Data Flow Diagram (DFD)** | [`docs/Architecture_and_Diagrams.md`](Architecture_and_Diagrams.md#2-data-flow-diagrams-dfd-level-0--level-1) | Complete |
| 4 | **Entity Relationship Diagram (ERD)** | [`docs/Architecture_and_Diagrams.md`](Architecture_and_Diagrams.md#3-entity-relationship-diagram-erd) | Complete |
| 5 | **Database Schema** | [`docs/Database_Schema.md`](Database_Schema.md) & [`database/schema.sql`](../database/schema.sql) | Complete |
| 6 | **UI Wireframes & Screen Designs** | [`docs/UI_Wireframes_and_Screen_Designs.md`](UI_Wireframes_and_Screen_Designs.md) | Complete |
| 7 | **Frontend Application** | [`frontend/`](../frontend/) (React 18, Vite, Tailwind CSS, Recharts) | Complete |
| 8 | **Backend REST APIs** | [`backend/src/main/java/com/calibo/pulse/controller/`](../backend/src/main/java/com/calibo/pulse/controller/) | Complete |
| 9 | **Database Integration** | Spring Data JPA + MySQL 8 ([`application.yml`](../backend/src/main/resources/application.yml)) + H2 local profile ([`application-h2.yml`](../backend/src/main/resources/application-h2.yml)) + [`DataSeeder.java`](../backend/src/main/java/com/calibo/pulse/service/DataSeeder.java) | Complete |
| 10 | **Authentication & Role-Based Authorization** | [`SecurityConfig.java`](../backend/src/main/java/com/calibo/pulse/config/SecurityConfig.java), [`AuthController.java`](../backend/src/main/java/com/calibo/pulse/controller/AuthController.java), [`JwtService.java`](../backend/src/main/java/com/calibo/pulse/security/JwtService.java) | Complete |
| 11 | **Functional Attendance Module** | [`AttendanceService.java`](../backend/src/main/java/com/calibo/pulse/service/), [`TrainerMarkAttendance.jsx`](../frontend/src/pages/trainer/TrainerMarkAttendance.jsx), [`AdminAttendance.jsx`](../frontend/src/pages/admin/AdminAttendance.jsx), [`LearnerAttendance.jsx`](../frontend/src/pages/learner/LearnerAttendance.jsx) | Complete |
| 12 | **Functional Leave Management Module** | [`LeaveService.java`](../backend/src/main/java/com/calibo/pulse/service/), [`LearnerApplyLeave.jsx`](../frontend/src/pages/learner/LearnerApplyLeave.jsx), [`AdminLeaves.jsx`](../frontend/src/pages/admin/AdminLeaves.jsx) | Complete |
| 13 | **Daily & Monthly Reports** | [`ReportService.java`](../backend/src/main/java/com/calibo/pulse/service/), [`AdminReports.jsx`](../frontend/src/pages/admin/AdminReports.jsx) (CSV exports & summary tables) | Complete |
| 14 | **API Documentation** | [`docs/API_and_Testing.md`](API_and_Testing.md) & Swagger UI (`/swagger-ui.html`) | Complete |
| 15 | **GitHub Repository with Source Code** | Root [`Attendance/`](../) with [`.gitignore`](../.gitignore) & [`README.md`](../README.md) | Ready to Push |
| 16 | **Project Documentation & Final Demonstration** | [`README.md`](../README.md), [`docs/Final_Demonstration_Guide.md`](Final_Demonstration_Guide.md), and automated test suite | Complete |
