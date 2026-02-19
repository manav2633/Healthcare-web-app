package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.PatientVaccination;

public interface PatientVaccinationRepository extends JpaRepository<PatientVaccination, Long> {

    List<PatientVaccination> findByPatientId(Long patientId);

    // EXISTING QUERY - Keep this for backward compatibility
    @Query(value = """
            SELECT
                pv.id,
                pv.patient_id as patientId,
                pv.vaccination_id as vaccinationId,
                vm.vaccine_name as vaccineName,
                vc.category_name as categoryName,
                pv.dose_number as doseNumber,
                pv.vaccination_date as vaccinationDate,
                pv.batch_number as batchNumber,
                pv.administered_by as administeredBy,
                pv.facility_id as facilityId,
                pv.adverse_event as adverseEvent,
                pv.is_active as isActive,
                pv.created_at as createdAt,
                pv.updated_at as updatedAt
            FROM patient_vaccination pv
            LEFT JOIN vaccination_master vm ON pv.vaccination_id = vm.id
            LEFT JOIN vaccination_category vc ON vm.category_id = vc.id
            WHERE (:search IS NULL OR
                LOWER(vm.vaccine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(pv.batch_number) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:patientId IS NULL OR pv.patient_id = CAST(:patientId AS BIGINT))
            AND (:vaccinationId IS NULL OR pv.vaccination_id = CAST(:vaccinationId AS BIGINT))
            AND (:categoryId IS NULL OR vm.category_id = CAST(:categoryId AS BIGINT))
            AND (:isActive IS NULL OR pv.is_active = :isActive)
            ORDER BY pv.vaccination_date DESC, pv.updated_at DESC
            """, countQuery = """
            SELECT COUNT(*)
            FROM patient_vaccination pv
            LEFT JOIN vaccination_master vm ON pv.vaccination_id = vm.id
            LEFT JOIN vaccination_category vc ON vm.category_id = vc.id
            WHERE (:search IS NULL OR
                LOWER(vm.vaccine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(pv.batch_number) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:patientId IS NULL OR pv.patient_id = CAST(:patientId AS BIGINT))
            AND (:vaccinationId IS NULL OR pv.vaccination_id = CAST(:vaccinationId AS BIGINT))
            AND (:categoryId IS NULL OR vm.category_id = CAST(:categoryId AS BIGINT))
            AND (:isActive IS NULL OR pv.is_active = :isActive)
            """, nativeQuery = true)
    Page<Map<String, Object>> getPatientVaccinationReport(
            @Param("search") String search,
            @Param("patientId") String patientId,
            @Param("vaccinationId") String vaccinationId,
            @Param("categoryId") String categoryId,
            @Param("isActive") Boolean isActive,
            Pageable pageable);

    // NEW QUERY - Full vaccination schedule with status flags
    @Query(value = """
            WITH patient_vaccinations AS (
                SELECT
                    pv.vaccination_id,
                    COUNT(*) as doses_given,
                    MAX(pv.vaccination_date) as last_given_date,
                    MAX(pv.id) as last_vaccination_id
                FROM patient_vaccination pv
                WHERE pv.patient_id = :patientId
                AND pv.is_active = true
                GROUP BY pv.vaccination_id
            )
            SELECT
                vm.id as vaccinationId,
                vm.category_id as categoryId,
                vc.category_name as categoryName,
                vm.vaccine_name as vaccineName,
                vm.gender,
                vm.default_total_doses as defaultTotalDoses,
                vm.dose_gap_days as doseGapDays,
                vc.min_age_months as minAgeMonths,
                vc.max_age_months as maxAgeMonths,
                vm.is_mandatory as isMandatory,
                vm.notes,
                COALESCE(pv.doses_given, 0) as dosesGiven,
                TO_CHAR(pv.last_given_date, 'YYYY-MM-DD') as lastGivenDate,
                pv.last_vaccination_id as lastVaccinationId,
                CASE
                    -- If ANY dose has been given, mark as GIVEN (even if not all doses completed)
                    WHEN pv.doses_given IS NOT NULL AND pv.doses_given > 0 THEN 'GIVEN'

                    -- If patient age has passed the maximum age for this category, it's OVERDUE
                    WHEN :patientAgeMonths > vc.max_age_months THEN 'OVERDUE'

                    -- If patient age is at or past the minimum age (but within max), it's also OVERDUE
                    WHEN :patientAgeMonths >= vc.min_age_months THEN 'OVERDUE'

                    -- If patient hasn't reached the minimum age yet, it's UPCOMING
                    ELSE 'UPCOMING'
                END as status
            FROM vaccination_master vm
            INNER JOIN vaccination_category vc ON vm.category_id = vc.id
            LEFT JOIN patient_vaccinations pv ON vm.id = pv.vaccination_id
            WHERE vm.is_active = true
            AND vc.is_active = true
            AND (vm.gender = :patientGender OR vm.gender = 'ALL')
            AND (:search IS NULL OR :search = '' OR
                LOWER(vm.vaccine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(vc.category_name) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:categoryId IS NULL OR vm.category_id = CAST(:categoryId AS BIGINT))
            AND (:isActive IS NULL OR vm.is_active = :isActive)
            ORDER BY
                CASE
                    -- GIVEN vaccinations come first
                    WHEN pv.doses_given IS NOT NULL AND pv.doses_given > 0 THEN 1
                    -- OVERDUE vaccinations come second
                    WHEN :patientAgeMonths > vc.max_age_months THEN 2
                    WHEN :patientAgeMonths >= vc.min_age_months THEN 2
                    -- UPCOMING vaccinations come last
                    ELSE 3
                END,
                vc.sort_order ASC,
                vm.vaccine_name ASC
            """, nativeQuery = true)
    List<Map<String, Object>> getPatientVaccinationSchedule(
            @Param("patientId") Long patientId,
            @Param("patientAgeMonths") Integer patientAgeMonths,
            @Param("patientGender") String patientGender,
            @Param("search") String search,
            @Param("categoryId") String categoryId,
            @Param("isActive") Boolean isActive);
}