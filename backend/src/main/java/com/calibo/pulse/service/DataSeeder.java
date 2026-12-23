package com.calibo.pulse.service;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.*;
import com.calibo.pulse.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final DateTimeFormatter NOTIF_DT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final boolean seedEnabled;
    private final UserRepository userRepo;
    private final TrainerRepository trainerRepo;
    private final BatchRepository batchRepo;
    private final LearnerRepository learnerRepo;
    private final LearnerBatchRepository learnerBatchRepo;
    private final TrainerBatchRepository trainerBatchRepo;
    private final LeaveApplicationRepository leaveRepo;
    private final LeaveApprovalRepository approvalRepo;
    private final AttendanceRepository attendanceRepo;
    private final HolidayRepository holidayRepo;
    private final NotificationRepository notifRepo;
    private final SettingsService settingsService;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(@Value("${app.seed.enabled:true}") boolean seedEnabled,
                      UserRepository userRepo,
                      TrainerRepository trainerRepo,
                      BatchRepository batchRepo,
                      LearnerRepository learnerRepo,
                      LearnerBatchRepository learnerBatchRepo,
                      TrainerBatchRepository trainerBatchRepo,
                      LeaveApplicationRepository leaveRepo,
                      LeaveApprovalRepository approvalRepo,
                      AttendanceRepository attendanceRepo,
                      HolidayRepository holidayRepo,
                      NotificationRepository notifRepo,
                      SettingsService settingsService,
                      PasswordEncoder passwordEncoder) {
        this.seedEnabled = seedEnabled;
        this.userRepo = userRepo;
        this.trainerRepo = trainerRepo;
        this.batchRepo = batchRepo;
        this.learnerRepo = learnerRepo;
        this.learnerBatchRepo = learnerBatchRepo;
        this.trainerBatchRepo = trainerBatchRepo;
        this.leaveRepo = leaveRepo;
        this.approvalRepo = approvalRepo;
        this.attendanceRepo = attendanceRepo;
        this.holidayRepo = holidayRepo;
        this.notifRepo = notifRepo;
        this.settingsService = settingsService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        settingsService.ensureDefaults();
        if (!seedEnabled) {
            log.info("Demo seed disabled (app.seed.enabled=false).");
            return;
        }
        if (userRepo.existsById("ADM001") && attendanceRepo.count() >= 432) {
            log.info("Calibo dataset already present ({} users, {} attendance records). Skipping duplicate import.",
                userRepo.count(), attendanceRepo.count());
            return;
        }

        log.info("Importing Calibo AI Academy dataset from classpath seed CSVs...");
        seedAdmins();
        seedTrainers();
        seedBatches();
        seedLearners();
        seedHolidays();
        seedLeaveApplications();
        seedAttendance();
        seedNotifications();
        log.info("Demo seed complete: {} users, {} trainers, {} batches, {} learners, {} attendance, {} leaves, {} holidays, {} notifications.",
            userRepo.count(), trainerRepo.count(), batchRepo.count(), learnerRepo.count(),
            attendanceRepo.count(), leaveRepo.count(), holidayRepo.count(), notifRepo.count());
    }

    private List<String[]> readCsv(String path) {
        List<String[]> rows = new ArrayList<>();
        try (BufferedReader br = new BufferedReader(
            new InputStreamReader(new ClassPathResource(path).getInputStream(), StandardCharsets.UTF_8))) {
            String line = br.readLine(); // skip header
            while ((line = br.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                rows.add(line.split(",", -1));
            }
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to read seed file " + path + ": " + ex.getMessage(), ex);
        }
        return rows;
    }

    private LocalDate parseDate(String s) {
        String clean = s.trim();
        if (clean.contains(" ")) clean = clean.substring(0, clean.indexOf(' '));
        return LocalDate.parse(clean);
    }

    private void seedAdmins() {
        String adminHash = passwordEncoder.encode("Admin@Calibo2026");
        for (String[] r : readCsv("seed/admins.csv")) {
            String id = r[0].trim();
            if (userRepo.existsById(id)) continue;
            User u = new User();
            u.setUserId(id);
            u.setFullName(r[1].trim());
            u.setEmail(r[2].trim().toLowerCase());
            u.setMobileNumber(r[3].trim());
            u.setPasswordHash(adminHash);
            u.setRole(Role.ADMIN);
            u.setAccountStatus("Active".equalsIgnoreCase(r[4].trim()) ? AccountStatus.ACTIVE : AccountStatus.INACTIVE);
            u.setDemoData(true);
            userRepo.save(u);
        }
    }

    private void seedTrainers() {
        String trainerHash = passwordEncoder.encode("Trainer@Calibo2026");
        Map<String, String> specs = Map.of(
            "TRN001", "Generative AI & LLMs",
            "TRN002", "Python Full Stack",
            "TRN003", "Data Analytics & BI",
            "TRN004", "Java Spring Boot"
        );
        for (String[] r : readCsv("seed/trainers.csv")) {
            String id = r[0].trim();
            if (trainerRepo.existsById(id)) continue;
            AccountStatus status = "Active".equalsIgnoreCase(r[4].trim()) ? AccountStatus.ACTIVE : AccountStatus.INACTIVE;
            User u = userRepo.findById(id).orElseGet(() -> {
                User nu = new User();
                nu.setUserId(id);
                nu.setFullName(r[1].trim());
                nu.setEmail(r[2].trim().toLowerCase());
                nu.setMobileNumber(r[3].trim());
                nu.setPasswordHash(trainerHash);
                nu.setRole(Role.TRAINER);
                nu.setAccountStatus(status);
                nu.setDemoData(true);
                return userRepo.save(nu);
            });
            Trainer t = new Trainer();
            t.setTrainerId(id);
            t.setUser(u);
            t.setSpecialization(specs.getOrDefault(id, "Technical Training"));
            t.setAccountStatus(status);
            trainerRepo.save(t);
        }
    }

    private void seedBatches() {
        for (String[] r : readCsv("seed/batches.csv")) {
            String id = r[0].trim();
            if (batchRepo.existsById(id)) continue;
            Trainer trainer = trainerRepo.findById(r[5].trim())
                .orElseThrow(() -> new IllegalStateException("Missing trainer FK for batch " + id + ": " + r[5]));
            Batch b = new Batch();
            b.setBatchId(id);
            b.setBatchName(r[1].trim());
            b.setCourseName(r[2].trim());
            b.setStartDate(parseDate(r[3]));
            b.setEndDate(parseDate(r[4]));
            b.setPrimaryTrainer(trainer);
            b.setBatchStatus(BatchStatus.valueOf(r[6].trim().toUpperCase()));
            b.setDemoData(true);
            batchRepo.save(b);

            if (!trainerBatchRepo.existsByTrainerTrainerIdAndBatchBatchIdAndActiveTrue(trainer.getTrainerId(), b.getBatchId())) {
                TrainerBatch tb = new TrainerBatch();
                tb.setTrainer(trainer);
                tb.setBatch(b);
                tb.setAssignedDate(b.getStartDate());
                tb.setActive(true);
                trainerBatchRepo.save(tb);
            }
        }
    }

    private void seedLearners() {
        String learnerHash = passwordEncoder.encode("Learner@Calibo2026");
        for (String[] r : readCsv("seed/learners.csv")) {
            String id = r[0].trim();
            if (learnerRepo.existsById(id)) continue;
            Batch batch = batchRepo.findById(r[4].trim())
                .orElseThrow(() -> new IllegalStateException("Missing batch FK for learner " + id + ": " + r[4]));
            AccountStatus status = "Active".equalsIgnoreCase(r[7].trim()) ? AccountStatus.ACTIVE : AccountStatus.INACTIVE;
            User u = userRepo.findById(id).orElseGet(() -> {
                User nu = new User();
                nu.setUserId(id);
                nu.setFullName(r[1].trim());
                nu.setEmail(r[2].trim().toLowerCase());
                nu.setMobileNumber(r[3].trim());
                nu.setPasswordHash(learnerHash);
                nu.setRole(Role.LEARNER);
                nu.setAccountStatus(status);
                nu.setDemoData(true);
                return userRepo.save(nu);
            });
            Learner l = new Learner();
            l.setLearnerId(id);
            l.setUser(u);
            l.setCurrentBatch(batch);
            l.setCourseName(r[5].trim());
            l.setJoiningDate(parseDate(r[6]));
            l.setAccountStatus(status);
            learnerRepo.save(l);

            if (!learnerBatchRepo.existsByLearnerLearnerIdAndBatchBatchIdAndActiveTrue(id, batch.getBatchId())) {
                LearnerBatch lb = new LearnerBatch();
                lb.setLearner(l);
                lb.setBatch(batch);
                lb.setAssignedDate(l.getJoiningDate());
                lb.setActive(true);
                lb.setAssignedBy("ADM001");
                lb.setNotes("Initial demo seed enrollment");
                learnerBatchRepo.save(lb);
            }
        }
    }

    private void seedHolidays() {
        for (String[] r : readCsv("seed/holidays.csv")) {
            String id = r[0].trim();
            if (holidayRepo.existsById(id)) continue;
            Holiday h = new Holiday();
            h.setHolidayId(id);
            h.setHolidayDate(parseDate(r[1]));
            h.setHolidayName(r[2].trim());
            h.setApplicableTo(r[3].trim());
            h.setDescription(r[4].trim());
            holidayRepo.save(h);
        }
    }

    private void seedLeaveApplications() {
        for (String[] r : readCsv("seed/leave_applications.csv")) {
            String id = r[0].trim();
            if (leaveRepo.existsById(id)) continue;
            Learner l = learnerRepo.findById(r[1].trim())
                .orElseThrow(() -> new IllegalStateException("Missing learner FK for leave " + id));
            Batch b = batchRepo.findById(r[2].trim())
                .orElseThrow(() -> new IllegalStateException("Missing batch FK for leave " + id));
            Trainer reviewer = r[8].trim().isEmpty() ? null : trainerRepo.findById(r[8].trim()).orElse(null);

            LeaveApplication la = new LeaveApplication();
            la.setLeaveApplicationId(id);
            la.setLearner(l);
            la.setBatch(b);
            la.setLeaveType(LeaveType.fromLabel(r[3]));
            la.setFromDate(parseDate(r[4]));
            la.setToDate(parseDate(r[5]));
            la.setReason(r[6].trim());
            la.setLeaveStatus(LeaveStatus.fromLabel(r[7]));
            la.setReviewedByTrainer(reviewer);
            la.setReviewedByUser(reviewer != null ? reviewer.getUser() : null);
            la.setReviewerRemarks(r[9].trim());
            la.setSubmissionDate(parseDate(r[10]));
            if (la.getLeaveStatus() != LeaveStatus.PENDING) {
                la.setReviewedAt(la.getSubmissionDate().atTime(15, 0));
            }
            leaveRepo.save(la);

            if (la.getLeaveStatus() != LeaveStatus.PENDING) {
                LeaveApproval ap = new LeaveApproval();
                ap.setLeaveApplication(la);
                ap.setReviewerUser(la.getLeaveStatus() == LeaveStatus.CANCELLED ? l.getUser()
                    : (reviewer != null ? reviewer.getUser() : null));
                ap.setReviewerRole(la.getLeaveStatus() == LeaveStatus.CANCELLED ? Role.LEARNER : Role.TRAINER);
                ap.setDecision(la.getLeaveStatus());
                ap.setRemarks(la.getReviewerRemarks());
                ap.setDecidedAt(la.getReviewedAt());
                approvalRepo.save(ap);
            }
        }
    }

    private void seedAttendance() {
        Map<String, Learner> learnerMap = new HashMap<>();
        learnerRepo.findAll().forEach(l -> learnerMap.put(l.getLearnerId(), l));
        Map<String, Batch> batchMap = new HashMap<>();
        batchRepo.findAll().forEach(b -> batchMap.put(b.getBatchId(), b));
        Map<String, Trainer> trainerMap = new HashMap<>();
        trainerRepo.findAll().forEach(t -> trainerMap.put(t.getTrainerId(), t));
        Map<String, LeaveApplication> leaveMap = new HashMap<>();
        leaveRepo.findAll().forEach(lv -> leaveMap.put(lv.getLeaveApplicationId(), lv));

        Set<String> existingIds = new HashSet<>();
        Set<String> existingKeys = new HashSet<>();
        attendanceRepo.findAll().forEach(a -> {
            existingIds.add(a.getAttendanceId());
            existingKeys.add(a.getLearner().getLearnerId() + "|" + a.getBatch().getBatchId() + "|" + a.getAttendanceDate());
        });

        List<Attendance> toSave = new ArrayList<>();
        int skipped = 0;
        for (String[] r : readCsv("seed/attendance.csv")) {
            String id = r[0].trim();
            if (existingIds.contains(id)) continue;
            String learnerId = r[1].trim();
            String batchId = r[2].trim();
            LocalDate date = parseDate(r[3]);
            String composite = learnerId + "|" + batchId + "|" + date;

            if (existingKeys.contains(composite)) {
                log.warn("Skipping duplicate attendance record for ({}, {}, {})", learnerId, batchId, date);
                skipped++;
                continue;
            }

            Learner l = learnerMap.get(learnerId);
            if (l == null) throw new IllegalStateException("Missing learner FK for attendance " + id);
            Batch b = batchMap.get(batchId);
            if (b == null) throw new IllegalStateException("Missing batch FK for attendance " + id);
            Trainer t = r[5].trim().isEmpty() ? null : trainerMap.get(r[5].trim());
            LeaveApplication lv = r[7].trim().isEmpty() ? null : leaveMap.get(r[7].trim());

            Attendance a = new Attendance();
            a.setAttendanceId(id);
            a.setLearner(l);
            a.setBatch(b);
            a.setAttendanceDate(date);
            a.setStatus(AttendanceStatus.fromLabel(r[4]));
            a.setMarkedByTrainer(t);
            a.setMarkedByUser(t != null ? t.getUser() : null);
            a.setRemarks(r[6].trim().isEmpty() ? null : r[6].trim());
            a.setLeaveApplication(lv);
            a.setDemoData(true);
            toSave.add(a);
            existingIds.add(id);
            existingKeys.add(composite);
        }
        if (!toSave.isEmpty()) {
            attendanceRepo.saveAll(toSave);
        }
        if (skipped > 0) {
            log.warn("Seed attendance skipped {} duplicate row(s).", skipped);
        }
    }

    private void seedNotifications() {
        for (String[] r : readCsv("seed/notifications.csv")) {
            String id = r[0].trim();
            if (notifRepo.existsById(id)) continue;
            User recipient = userRepo.findById(r[1].trim())
                .orElseThrow(() -> new IllegalStateException("Missing recipient FK for notification " + id));
            LeaveApplication lv = r[7].trim().isEmpty() ? null : leaveRepo.findById(r[7].trim()).orElse(null);

            Notification n = new Notification();
            n.setNotificationId(id);
            n.setRecipient(recipient);
            n.setRecipientRole(Role.valueOf(r[2].trim().toUpperCase()));
            n.setNotificationType(r[3].trim());
            n.setMessage(r[4].trim());
            n.setCreatedAt(LocalDateTime.parse(r[5].trim(), NOTIF_DT));
            n.setReadStatus("Read".equalsIgnoreCase(r[6].trim()) ? ReadStatus.READ : ReadStatus.UNREAD);
            n.setRelatedLeaveApplication(lv);
            n.setDedupKey("SEED_" + id);
            notifRepo.save(n);
        }
    }
}
