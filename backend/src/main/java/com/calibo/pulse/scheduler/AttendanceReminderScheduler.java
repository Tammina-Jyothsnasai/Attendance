package com.calibo.pulse.scheduler;

import com.calibo.pulse.entity.Attendance;
import com.calibo.pulse.entity.Batch;
import com.calibo.pulse.entity.Learner;
import com.calibo.pulse.entity.Trainer;
import com.calibo.pulse.entity.enums.AccountStatus;
import com.calibo.pulse.entity.enums.BatchStatus;
import com.calibo.pulse.repository.AttendanceRepository;
import com.calibo.pulse.repository.BatchRepository;
import com.calibo.pulse.repository.LearnerRepository;
import com.calibo.pulse.service.AttendanceCalculationService;
import com.calibo.pulse.service.NotificationService;
import com.calibo.pulse.service.RiskEngineService;
import com.calibo.pulse.service.SettingsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class AttendanceReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(AttendanceReminderScheduler.class);

    private final BatchRepository batchRepo;
    private final AttendanceRepository attendanceRepo;
    private final LearnerRepository learnerRepo;
    private final AttendanceCalculationService calcService;
    private final RiskEngineService riskEngine;
    private final NotificationService notificationService;
    private final SettingsService settingsService;

    public AttendanceReminderScheduler(BatchRepository batchRepo,
                                       AttendanceRepository attendanceRepo,
                                       LearnerRepository learnerRepo,
                                       AttendanceCalculationService calcService,
                                       RiskEngineService riskEngine,
                                       NotificationService notificationService,
                                       SettingsService settingsService) {
        this.batchRepo = batchRepo;
        this.attendanceRepo = attendanceRepo;
        this.learnerRepo = learnerRepo;
        this.calcService = calcService;
        this.riskEngine = riskEngine;
        this.notificationService = notificationService;
        this.settingsService = settingsService;
    }

    @Scheduled(cron = "${app.scheduler.reminder-cron}")
    public void sendTrainerAttendanceReminders() {
        LocalDate today = LocalDate.now();
        int sent = runTrainerReminderCheck(today);
        log.info("Trainer attendance reminder job completed for {}: {} reminder(s) sent.", today, sent);
    }

    public int runTrainerReminderCheck(LocalDate targetDate) {
        int sent = 0;
        List<Batch> activeBatches = batchRepo.findByBatchStatus(BatchStatus.ACTIVE);
        for (Batch batch : activeBatches) {
            if (calcService.isHoliday(targetDate, batch.getBatchId())) continue;
            if (attendanceRepo.existsByBatchBatchIdAndAttendanceDate(batch.getBatchId(), targetDate)) continue;
            Trainer t = batch.getPrimaryTrainer();
            if (t == null || t.getUser() == null || t.getAccountStatus() != AccountStatus.ACTIVE) continue;

            String dedup = "REMINDER_" + batch.getBatchId() + "_" + targetDate;
            if (notificationService.create(
                t.getUser(),
                "Attendance Reminder",
                "Reminder: Please complete today's attendance marking for your assigned batch (" + batch.getBatchName() + ").",
                null,
                batch.getBatchId(),
                dedup
            ) != null) {
                sent++;
            }
        }
        return sent;
    }

    @Scheduled(cron = "${app.scheduler.risk-scan-cron}")
    public void runDailyRiskScan() {
        LocalDate today = LocalDate.now();
        int sent = runRiskAlertScan(today);
        log.info("Daily attendance risk scan completed for {}: {} alert(s) sent.", today, sent);
    }

    public int runRiskAlertScan(LocalDate refDate) {
        double threshold = settingsService.getDouble(SettingsService.KEY_MIN_ATTENDANCE_THRESHOLD, 75.0);
        int sent = 0;
        int atRiskCount = 0;
        List<Learner> learners = learnerRepo.findByAccountStatus(AccountStatus.ACTIVE);

        for (Learner l : learners) {
            List<Attendance> recs = attendanceRepo.findByLearnerLearnerIdOrderByAttendanceDateAsc(l.getLearnerId());
            AttendanceCalculationService.Stats stats = calcService.calculate(recs);
            if (stats.countableDays == 0) continue;

            RiskEngineService.RiskAssessment assessment = riskEngine.assess(stats, recs, threshold);
            if ("Critical".equals(assessment.riskCategory) || "At Risk".equals(assessment.riskCategory)) {
                atRiskCount++;
                String dedup = "RISK_" + l.getLearnerId() + "_" + refDate;
                String type = "Critical".equals(assessment.riskCategory) ? "Critical Attendance Alert" : "Low Attendance Alert";
                if (notificationService.create(
                    l.getUser(),
                    type,
                    assessment.message,
                    null,
                    l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null,
                    dedup
                ) != null) {
                    sent++;
                }
            } else if ("Approaching Risk".equals(assessment.riskCategory)) {
                String dedup = "APPROACH_" + l.getLearnerId() + "_" + refDate;
                if (notificationService.create(
                    l.getUser(),
                    "Low Attendance Alert",
                    "Warning: Your attendance is approaching the " + (int) threshold + "% minimum requirement (" +
                        String.format("%.1f%%", stats.attendancePercentage) + ").",
                    null,
                    l.getCurrentBatch() != null ? l.getCurrentBatch().getBatchId() : null,
                    dedup
                ) != null) {
                    sent++;
                }
            }
        }

        if (atRiskCount > 0) {
            notificationService.notifyAdmins(
                "Attendance Risk Summary",
                atRiskCount + " active learner(s) are below the " + (int) threshold + "% attendance requirement and need follow-up.",
                null,
                null,
                "ADMIN_RISK_" + refDate
            );
        }
        return sent;
    }
}
