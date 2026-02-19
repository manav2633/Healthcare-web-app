package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.CalculationHistory;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for CalculationHistory entity
 */
@Repository
public interface CalculationHistoryRepository extends JpaRepository<CalculationHistory, Long> {

    /**
     * Find all calculations for a specific patient
     */
    List<CalculationHistory> findByPatientIdAndIsDeletedFalseOrderByCalculationDateDesc(Long patientId);

    /**
     * Find all calculations by a specific user
     */
    List<CalculationHistory> findByUserIdAndIsDeletedFalseOrderByCalculationDateDesc(Long userId);

    /**
     * Find all calculations for a specific calculator
     */
    @Query("SELECT ch FROM CalculationHistory ch WHERE ch.calculator.calculatorCode = :calculatorCode AND ch.isDeleted = false ORDER BY ch.calculationDate DESC")
    List<CalculationHistory> findByCalculatorCode(@Param("calculatorCode") String calculatorCode);

    /**
     * Find patient's calculations for a specific calculator
     */
    @Query("SELECT ch FROM CalculationHistory ch WHERE ch.patientId = :patientId AND ch.calculator.calculatorCode = :calculatorCode AND ch.isDeleted = false ORDER BY ch.calculationDate DESC")
    List<CalculationHistory> findByPatientIdAndCalculatorCode(@Param("patientId") Long patientId,
            @Param("calculatorCode") String calculatorCode);

    /**
     * Find calculations within a date range
     */
    @Query("SELECT ch FROM CalculationHistory ch WHERE ch.calculationDate BETWEEN :startDate AND :endDate AND ch.isDeleted = false ORDER BY ch.calculationDate DESC")
    List<CalculationHistory> findByDateRange(@Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);

    /**
     * Count calculations for a calculator
     */
    @Query("SELECT COUNT(ch) FROM CalculationHistory ch WHERE ch.calculator.calculatorCode = :calculatorCode AND ch.isDeleted = false")
    Long countByCalculatorCode(@Param("calculatorCode") String calculatorCode);

    /**
     * Get recent calculations (last N)
     */
    List<CalculationHistory> findTop10ByIsDeletedFalseOrderByCalculationDateDesc();
}
