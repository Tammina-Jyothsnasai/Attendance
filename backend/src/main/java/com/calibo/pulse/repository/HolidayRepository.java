package com.calibo.pulse.repository;

import com.calibo.pulse.entity.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface HolidayRepository extends JpaRepository<Holiday, String> {
    List<Holiday> findAllByOrderByHolidayDateAsc();
    boolean existsByHolidayDateAndApplicableTo(LocalDate date, String applicableTo);
    List<Holiday> findByHolidayDateBetweenOrderByHolidayDateAsc(LocalDate from, LocalDate to);
    List<Holiday> findByHolidayDate(LocalDate date);
}
