package com.calibo.pulse;

import com.calibo.pulse.entity.*;
import com.calibo.pulse.entity.enums.AttendanceStatus;
import com.calibo.pulse.repository.HolidayRepository;
import com.calibo.pulse.service.AttendanceCalculationService;
import com.calibo.pulse.service.RiskEngineService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

class AttendanceAndRiskUnitTest {

    private Attendance rec(String date, AttendanceStatus status) {
        Batch b = new Batch();
        b.setBatchId("BAT001");
        Attendance a = new Attendance();
        a.setBatch(b);
        a.setAttendanceDate(LocalDate.parse(date));
        a.setStatus(status);
        return a;
    }

    @Test
    void brdExampleCalculatesNinetyPercentExcludingApprovedLeave() {
        HolidayRepository holRepo = Mockito.mock(HolidayRepository.class);
        when(holRepo.findAllByOrderByHolidayDateAsc()).thenReturn(List.of());
        AttendanceCalculationService calc = new AttendanceCalculationService(holRepo);

        List<Attendance> recs = new ArrayList<>();
        int day = 1;
        for (int i = 0; i < 16; i++) recs.add(rec(String.format("2026-11-%02d", day++), AttendanceStatus.PRESENT));
        for (int i = 0; i < 2; i++) recs.add(rec(String.format("2026-11-%02d", day++), AttendanceStatus.LATE));
        for (int i = 0; i < 2; i++) recs.add(rec(String.format("2026-11-%02d", day++), AttendanceStatus.ABSENT));
        for (int i = 0; i < 2; i++) recs.add(rec(String.format("2026-11-%02d", day++), AttendanceStatus.ON_LEAVE));

        AttendanceCalculationService.Stats s = calc.calculate(recs);
        assertEquals(22, s.totalRecordedDays);
        assertEquals(16, s.presentDays);
        assertEquals(2, s.lateDays);
        assertEquals(2, s.absentDays);
        assertEquals(2, s.approvedLeaveDays);
        assertEquals(18, s.attendedDays);
        assertEquals(20, s.countableDays);
        assertEquals(90.0, s.attendancePercentage);
    }

    @Test
    void riskEngineCalculatesRecoveryClassesCorrectly() {
        HolidayRepository holRepo = Mockito.mock(HolidayRepository.class);
        when(holRepo.findAllByOrderByHolidayDateAsc()).thenReturn(List.of());
        AttendanceCalculationService calc = new AttendanceCalculationService(holRepo);
        RiskEngineService risk = new RiskEngineService();

        // 5 attended, 2 absent, 2 approved leave -> 5/7 = 71.43% -> need 1 consecutive class to hit 6/8 = 75%
        List<Attendance> recs = List.of(
            rec("2026-11-02", AttendanceStatus.PRESENT),
            rec("2026-11-03", AttendanceStatus.PRESENT),
            rec("2026-11-04", AttendanceStatus.PRESENT),
            rec("2026-11-05", AttendanceStatus.PRESENT),
            rec("2026-11-06", AttendanceStatus.PRESENT),
            rec("2026-11-10", AttendanceStatus.ON_LEAVE),
            rec("2026-11-11", AttendanceStatus.ON_LEAVE),
            rec("2026-11-12", AttendanceStatus.ABSENT),
            rec("2026-11-13", AttendanceStatus.ABSENT)
        );
        AttendanceCalculationService.Stats s = calc.calculate(recs);
        assertEquals(71.43, s.attendancePercentage);

        RiskEngineService.RiskAssessment assessment = risk.assess(s, recs, 75.0);
        assertEquals("At Risk", assessment.riskCategory);
        assertEquals("orange", assessment.color);
        assertEquals(1, assessment.classesToRecover);
        assertEquals(0, assessment.absencesTolerated);
    }

    @Test
    void riskEngineFlagsCriticalAndApproachingRisk() {
        HolidayRepository holRepo = Mockito.mock(HolidayRepository.class);
        when(holRepo.findAllByOrderByHolidayDateAsc()).thenReturn(List.of());
        AttendanceCalculationService calc = new AttendanceCalculationService(holRepo);
        RiskEngineService risk = new RiskEngineService();

        // 5 attended, 4 absent -> 55.56% Critical, needs 7 consecutive classes: (5+7)/(9+7) = 12/16 = 75%
        List<Attendance> crit = List.of(
            rec("2026-11-02", AttendanceStatus.PRESENT),
            rec("2026-11-03", AttendanceStatus.PRESENT),
            rec("2026-11-04", AttendanceStatus.PRESENT),
            rec("2026-11-05", AttendanceStatus.PRESENT),
            rec("2026-11-06", AttendanceStatus.PRESENT),
            rec("2026-11-10", AttendanceStatus.ABSENT),
            rec("2026-11-11", AttendanceStatus.ABSENT),
            rec("2026-11-12", AttendanceStatus.ABSENT),
            rec("2026-11-13", AttendanceStatus.ABSENT)
        );
        RiskEngineService.RiskAssessment cr = risk.assess(calc.calculate(crit), crit, 75.0);
        assertEquals("Critical", cr.riskCategory);
        assertEquals("red", cr.color);
        assertEquals(7, cr.classesToRecover);
        assertEquals("Declining", cr.trend);

        // 7 attended, 2 absent -> 77.78% Approaching Risk, 0 absences tolerated (7/10 = 70%)
        List<Attendance> appr = List.of(
            rec("2026-11-02", AttendanceStatus.PRESENT),
            rec("2026-11-03", AttendanceStatus.PRESENT),
            rec("2026-11-04", AttendanceStatus.PRESENT),
            rec("2026-11-05", AttendanceStatus.PRESENT),
            rec("2026-11-06", AttendanceStatus.PRESENT),
            rec("2026-11-10", AttendanceStatus.PRESENT),
            rec("2026-11-11", AttendanceStatus.PRESENT),
            rec("2026-11-12", AttendanceStatus.ABSENT),
            rec("2026-11-13", AttendanceStatus.ABSENT)
        );
        RiskEngineService.RiskAssessment ar = risk.assess(calc.calculate(appr), appr, 75.0);
        assertEquals("Approaching Risk", ar.riskCategory);
        assertEquals("yellow", ar.color);
        assertEquals(0, ar.absencesTolerated);
    }

    @Test
    void holidaysAndPendingLeavesAreExcludedFromDenominator() {
        Holiday h = new Holiday();
        h.setHolidayDate(LocalDate.parse("2026-11-09"));
        h.setApplicableTo("All Batches");
        HolidayRepository holRepo = Mockito.mock(HolidayRepository.class);
        when(holRepo.findAllByOrderByHolidayDateAsc()).thenReturn(List.of(h));

        AttendanceCalculationService calc = new AttendanceCalculationService(holRepo);
        List<Attendance> recs = List.of(
            rec("2026-11-06", AttendanceStatus.PRESENT),
            rec("2026-11-09", AttendanceStatus.ABSENT), // holiday: excluded
            rec("2026-11-10", AttendanceStatus.PENDING), // pending: excluded
            rec("2026-11-11", AttendanceStatus.ABSENT)
        );
        AttendanceCalculationService.Stats s = calc.calculate(recs);
        assertEquals(1, s.holidayDaysExcluded);
        assertEquals(1, s.pendingDays);
        assertEquals(2, s.countableDays);
        assertEquals(50.0, s.attendancePercentage);
    }
}
